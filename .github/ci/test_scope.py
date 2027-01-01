from scope import classify
assert classify(['README.md','docs/help.md'])=='docs'
assert classify(['docs/x.md','src/locales/ru.ts'])=='standard'
assert classify(['src/App.tsx','src/view.css'])=='standard'
assert classify(['src/media/useRecording.ts','README.md'])=='browser'
assert classify(['src/audioEngine.ts'])=='browser'
assert classify(['tests/e2e/video.spec.ts'])=='browser'
assert classify([])=='standard'
