const defaultTemplate={id:'default',label:'default'} as const;
const tabletTemplate={id:'tablet',label:'Tablet'} as const;
const liquidTemplate={id:'liquid',label:'Liquid'} as const;
export const interfaceTemplates=[defaultTemplate,tabletTemplate,liquidTemplate,{id:"editorial",label:"Editorial"},{id:"immersive",label:"Immersive"}] as const;
export type InterfaceTemplate=typeof interfaceTemplates[number];
export const interfaceTemplateStorageKey='anyminus:interface-template-v1';

export const standardTemplate=tabletTemplate;
export function resolveInterfaceTemplate(value:unknown):InterfaceTemplate{
 return interfaceTemplates.find(template=>template.id===value)??standardTemplate;
}
export function readInterfaceTemplate():InterfaceTemplate{
 try{return resolveInterfaceTemplate(localStorage.getItem(interfaceTemplateStorageKey))}
 catch{return standardTemplate}
}
export function saveInterfaceTemplate(id:InterfaceTemplate['id']){
 try{localStorage.setItem(interfaceTemplateStorageKey,resolveInterfaceTemplate(id).id)}
 catch{/* The active selection remains available for this session. */}
}
