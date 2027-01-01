import os, re, subprocess, json

def classify(paths):
    if paths and all(re.fullmatch(r'(?:docs/.*\.md|README\.md|AGENTS\.md|DEPLOYMENT\.md)', p) for p in paths):
        return 'docs'
    if any(re.search(r'^src/.*(?:recording|recorder|capture|audioengine|audiograph|mediastream|muxer|videosync|playbackengine|payment|authentication|telegramauth|webcodecs|exportvideo)|^playwright\.|^tests/(?:e2e|visual)/', p, re.I) for p in paths):
        return 'browser'
    return 'standard'

def git(*args):
    return subprocess.check_output(['git', *args], text=True).rstrip('\n')

def verified(head, proof):
    def api(path):
        return json.loads(subprocess.check_output(['gh','api','repos/'+os.environ['GITHUB_REPOSITORY']+'/actions/'+path]))
    try:
        for run in api('workflows/web.yml/runs?event=pull_request&status=success&head_sha='+head)['workflow_runs']:
            if run['head_sha'] != head or run['event'] != 'pull_request' or run['conclusion'] != 'success':
                continue
            if any(j['name'] == proof and j['conclusion']=='success' for j in api('runs/'+str(run['id'])+'/jobs')['jobs']):
                return True
    except (KeyError, ValueError, subprocess.CalledProcessError):
        print('No confirmed PR result. Running applicable checks.')
    return False

if __name__ == '__main__':
    parents = git('show','-s','--format=%P','HEAD').split()
    push = os.environ['GITHUB_EVENT_NAME']=='push'
    base = os.environ['BEFORE'] if push else os.environ['BASE']
    try:
        paths = git('diff','--no-renames','--name-only','-z',base,'HEAD').split('\0')[:-1]
        mode = classify(paths)
    except subprocess.CalledProcessError:
        mode = 'browser'
    proof = 'verified-'+git('rev-parse','HEAD^{tree}')+'-'+base
    if push and len(parents)==2 and parents[0]==base and mode!='docs' and verified(parents[1],proof):
        mode='promote'
    print('Selected:',mode,proof)
    with open(os.environ['GITHUB_OUTPUT'],'a') as f:
        print('mode='+mode, 'proof='+proof, sep='\n',file=f)
