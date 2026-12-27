import BaseModel from '#app/core/BaseModel.js';

const defaults={enabled:false,size:'large',contrast:true,room:true};
export default class ReadingPreferences extends BaseModel {
  static modelType='readingPreferences';
  constructor(json){
    super(json,defaults);
    const {enabled,size,room,contrast}=this.json;
    if(!['standard','large','largest'].includes(size)||[enabled,room,contrast].some(v=>typeof v!=='boolean'))
      throw Error('Unknown reading preference');
  }
  choices(){
    const {enabled,size,room,contrast}=this.json;
    return {enabled,size,room,contrast};
  }
}
