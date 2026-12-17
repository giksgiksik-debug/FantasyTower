export const CAT_SLEEP_MAGE_DIRECTIONS = ['S','SSW','SW','WSW','W','WNW','NW','NNW','N','NNE','NE','ENE','E','ESE','SE','SSE'];
export const CAT_SLEEP_MAGE_MUZZLE = [
 [134.2,75.7],[112.3,78.5],[89.9,76.9],[70.4,71.2],[56.8,62.2],[51.1,51.2],[54.2,40],[65.7,30.3],
 [83.8,23.4],[105.7,20.6],[128.1,22.2],[147.6,27.9],[161.2,36.9],[166.9,47.9],[163.8,59.1],[152.3,68.8]
];
const BASE='/assets/towers/cat_sleep_mage/', FRAME=224;
const ANIMS={idle:{frames:8,fps:6,loop:true},charge:{frames:8,fps:12,loop:false},hold:{frames:4,fps:8,loop:true},fire:{frames:8,fps:14,loop:false}};
export const CAT_SLEEP_MAGE_REQUIRED_TEXTURES=['cat_sleep_mage_idle','cat_sleep_mage_charge','cat_sleep_mage_hold','cat_sleep_mage_fire','cat_sleep_mage_projectile','cat_sleep_mage_sleep_ring','cat_sleep_mage_sleep_burst','cat_sleep_mage_sleep_zzz'];
export function loadCatSleepMageAssets(scene){
 for(const name of Object.keys(ANIMS))scene.load.spritesheet('cat_sleep_mage_'+name,BASE+'cat_sleep_mage_'+name+'.png',{frameWidth:FRAME,frameHeight:FRAME});
 scene.load.spritesheet('cat_sleep_mage_projectile',BASE+'cat_sleep_mage_projectile.png',{frameWidth:80,frameHeight:80});
 scene.load.spritesheet('cat_sleep_mage_sleep_ring',BASE+'cat_sleep_mage_sleep_ring.png',{frameWidth:256,frameHeight:128});
 scene.load.spritesheet('cat_sleep_mage_sleep_burst',BASE+'cat_sleep_mage_sleep_burst.png',{frameWidth:128,frameHeight:128});
 scene.load.spritesheet('cat_sleep_mage_sleep_zzz',BASE+'cat_sleep_mage_sleep_zzz.png',{frameWidth:96,frameHeight:96});
}
export function createCatSleepMageAnims(scene){
 const missing=CAT_SLEEP_MAGE_REQUIRED_TEXTURES.filter(k=>!scene.textures.exists(k));
 if(missing.length)throw new Error('Missing Cat Sleep Mage textures: '+missing.join(', '));
 for(const [name,cfg] of Object.entries(ANIMS))CAT_SLEEP_MAGE_DIRECTIONS.forEach((dir,row)=>{
  const key='cat_sleep_mage_'+name+'_'+dir;if(scene.anims.exists(key))return;
  scene.anims.create({key,frames:scene.anims.generateFrameNumbers('cat_sleep_mage_'+name,{start:row*cfg.frames,end:row*cfg.frames+cfg.frames-1}),frameRate:cfg.fps,repeat:cfg.loop?-1:0});
 });
 for(const [key,texture,frames,fps,repeat] of [
  ['cat_sleep_mage_sleep_ring_pulse','cat_sleep_mage_sleep_ring',8,10,-1],
  ['cat_sleep_mage_sleep_burst_hit','cat_sleep_mage_sleep_burst',8,16,0],
  ['cat_sleep_mage_sleep_zzz_loop','cat_sleep_mage_sleep_zzz',8,8,-1]
 ])if(!scene.anims.exists(key))scene.anims.create({key,frames:scene.anims.generateFrameNumbers(texture,{start:0,end:frames-1}),frameRate:fps,repeat});
}
export function catSleepMageDirectionIndex(dx,dy){const d=(Math.atan2(-dx,dy*2)*180/Math.PI+360)%360;return Math.round(d/22.5)%16;}
