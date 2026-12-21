// Production exports force this off and physically omit unapproved content packs.
export const LYRIC_CONFIG={allowDraftContentInDevelopment:true,maxOptions:5,maxSections:16,maxSectionLines:32,maxNpcPassages:40};
export const isLyricDevelopmentHost=location=>!!location&&['localhost','127.0.0.1','::1','[::1]'].includes(location.hostname);
