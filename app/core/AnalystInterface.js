import ReadingPreferences from '#app/core/ReadingPreferences.js';
import WordStudy from '#app/core/WordStudy.js';
import {VoiceStudy} from '#app/core/VoiceStudy.js';
import {LabStudy} from '#app/core/Lab.js';
import ModelFactory from '#app/core/ModelFactory.js';
import Observer from '#app/core/Observer.js';
import {Pattern,Parallel,Notebook,ChristStudy} from '#app/core/Research.js';
import AnalystWarehouse from '#app/core/AnalystWarehouse.js';

export default class AnalystInterface {
  #warehouse;
  #observer=new Observer();
  constructor(data){
    const factory=new ModelFactory().register('readingPreferences',ReadingPreferences).register('wordStudy',WordStudy).register('pattern',Pattern).register('history',Parallel).register('notebook',Notebook).register('christ',ChristStudy).register('lab',LabStudy).register('voice',VoiceStudy);
    this.#warehouse=new AnalystWarehouse(factory,this.#observer,data);
  }
  subscribe(fn){return this.#observer.subscribe(fn);}
  getSnapshot(){return this.#warehouse.getSnapshot();}
  command(action,value){this.#warehouse.command(action,value);}
  exportSave(){return this.#warehouse.exportSave();}
  restore(save){this.#warehouse.restore(save);}
  preferences(changes){return this.#warehouse.preferences(changes);}
  reference(text){return this.#warehouse.reference(text);}
  connections(relation){return this.#warehouse.connections(relation);}
  checkpoint(){return this.#warehouse.checkpoint();}
  revisit(entry){this.#warehouse.revisit(entry);}
  wordOptions(selection){return this.#warehouse.wordOptions(selection);}
  csv(tool=false){return this.#warehouse.csv(tool);}
}
