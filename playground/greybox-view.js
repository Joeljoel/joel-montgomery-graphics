import {registerSummitRail} from './summit-rail-wide.js?v=0.1731.0-dev';
import {marketFlowers} from './market-flowers.js?v=0.1731.0-dev';
import {hedgeLeaves} from './rim-leaves.js?v=rim-profile-1636';
import {waveShrub,finishShrubs} from './wave-shrub.js?v=0.1731.0-dev';
import {createWaveCanopyPrefix} from './wave-canopy-prefix.js?v=0.1731.0-dev';
import {finishShader} from './park-finishes.js?v=0.1731.0-dev';
import {palmOutlets} from './palm-outlets.js?v=0.1731.0-dev';
import {stationaryRoot} from './stationary-root.js?v=0.1061.0-dev';
import {registerWaveSouvenirTerrain,registerWaveSouvenirBridge} from './wave-souvenir-occlusion.js?v=0.1731.0-dev';
import {waveTerrainCover} from './wave-terrain-cover.js?v=0.1196.0-dev';
import {loadBreakerBox} from './shared-breaker.js?v=0.1513.0-dev';
import {uploadGuestPrefix as uploadPackedPrefix} from './guest-upload.js?v=0.788.0-dev';
import {spatialBatch,spatialBatchSteps,staticSpatialBatchSteps,retireSpatialBatch,chooseSpatialBatches,staticSpatialBatch,staticSpatialBatchSliced,staticInstanceBatch} from './spatial-batch.js?v=0.1731.0-dev';
import {shellSpatialBatch} from './shell-spatial.js?v=0.984.0-dev';
import {pondSpineOccluders,tightStaticFrustum} from './works-occlusion.js?v=0.1731.0-dev';
import {registerSummitReturnBounds} from './summit-main-frustum.js?v=0.1731.0-dev';
import {galleryCorner,galleryRigidFinish} from './gallery-corner.js?v=0.1372.0-dev';
import {reedwaterRangesSliced} from './reedwater-ranges.js?v=0.1731.0-dev';
import {tunnelLight,stripLights} from './summit-light.js?v=0.1194.0-dev';
import {mergeGeometries} from './vendor/BufferGeometryUtils.js';
import {targetOutline} from './target-outline.js?v=0.837.0-dev';
import {planterMaterial} from './planter-finish.js?v=0.1731.0-dev';
import {concessionPaving,concessionPot} from './hub-concession-tile.js?v=0.1731.0-dev';
import {hubSalvage,picnicPair} from './hub-salvage.js?v=0.1517.0-dev&npc=1';
import {concessionRefit} from './hub-kiosks.js?v=0.1731.0-dev';
import {arcadeView} from './hub-arcade.js?v=0.1517.0-dev&npc=1';
import {plantedBanks} from './garden-kit.js?v=west-ridge-scrub-1646';
import {shopkeepers} from './shopkeepers.js?v=0.1731.0-dev&npc=1';
import {storeDoors} from './store-doors.js?v=0.1731.0-dev';
import {dressSwimShop} from './swim-shop-art.js?v=0.1522.0-dev';
import {terraceSockets} from './hub-sockets.js?v=0.1731.0-dev';
import {marketCorbel,terraceFinish} from './hub-corbel.js?v=0.1731.0-dev';
import {courtTimber,timberFinish} from './hub-timber.js?v=0.1731.0-dev';
import {ladderFinish} from './hub-waterline.js?v=0.1731.0-dev';
import {hubSplashView} from './hub-splash-view.js?v=0.1731.0-dev';
import {foodSplashView} from './food-splash-view.js?v=0.1731.0-dev';
import {fitCourtPlanters} from './court-planters.js';
import {palmTerraceVendors} from './palm-terrace-vendors.js?v=0.1731.0-dev';
import {pierShelters} from './canopy-pier.js?v=0.1731.0-dev';
import {restParasol} from './canopy-rest-parasol.js?v=0.1315.0-dev';
import {sceneryShadows} from './scenery-shadows.js?v=0.1731.0-dev';
import {reedwaterCrownShadowsSliced,plazaStoneShadows} from './terrain-shadow-art.js?v=0.1731.0-dev';
import {replaceRainRock,trimDivideAtTutorialGate} from './divide-rain-art.js?v=0.1731.0-dev';
import {authoredSandstone} from './splash-stone-masks.js?v=0.482.0-dev';
import {shellBakeSteps} from './shell-bake-steps.js?v=0.1513.0-dev';
import {ROCK,rockPart,stoneSkin,bakeStone as bake,divideRainFace} from './splash-sandstone.js?v=0.1513.0-dev';
import {waveGuards} from './park-approach-finishes.js?v=0.1731.0-dev';
import {canopyBoardwalks} from './canopy-boardwalk.js?v=0.1731.0-dev';
import {waveFall} from './wave-fall.js?v=0.1486.0-dev';
import {canopyWaterSteps} from './canopy-water.js?v=0.1513.0-dev';
import {launchShoe,palmShutters,launchBays} from './palm-launch.js?v=0.1731.0-dev';
import {parkPaving,pondTerrace} from './sandstone-paving.js?v=0.1267.0-dev';
import {gapStone} from './gap-stone.js?v=0.1229.0-dev';
import {canopyGrove} from './canopy-grove.js?v=0.1731.0-dev';
import {inletFigs} from './inlet-figs.js?v=0.1406.0-dev';
import {bankEntrance} from './bank-entrance.js?v=0.1513.0-dev';
import {raftWakes} from './raft-wakes.js?v=0.436.0-dev';
import {wheelPlanters} from './wheel-planters.js?v=0.1513.0-dev';
import {wheelWestRock} from './wheel-west-rock.js?v=0.1513.0-dev';
import {wheelRearRock} from './wheel-rear-rock.js?v=0.1513.0-dev';
import {westTerrace} from './west-terrace.js?v=0.1731.0-dev';
import {openingCast} from './guest-art.js?v=0.1513.0-dev-style1161-hull1162';
import {palmFlow,pressureJets,summitRunoff} from './slide-flow.js?v=0.1731.0-dev';
import {cabinetArt,breakerDrop,fitBreaker,breakerGauge,breakerSlice} from './control-kit.js?v=0.1731.0-dev&bay=1';
import {pressureKit} from './pressure-kit.js?v=0.1731.0-dev';
import {waterOutlet} from './water-burst.js?v=0.1171.0-dev';
import {gapOutletPipes,openOutletRock,outletCrown,outletFaces,recessOutletCore} from './gap-outlet-collar.js?v=0.1517.0-dev';
import {gapOutletWater} from './gap-outlet-water.js?v=0.1731.0-dev';
import {worksPitView} from './works-pit-view.js?v=0.1731.0-dev';
import {worksUpperWallSteps} from './works-upper-wall.js?v=0.1508.0-dev';
import {transferCurrent} from './transfer-current.js?v=0.1514.0-dev';
import {worksVentilation} from './works-ventilation.js?v=0.1731.0-dev';
import {worksArenaView} from './works-arena-view.js?v=0.1731.0-dev&vent=1';
import {worksChaseView} from './works-chase-view.js?v=0.1731.0-dev';
import {dressSummit} from './summit-footings.js?v=0.1731.0-dev';
import {parkAsset} from './park-assets.js?v=0.1731.0-dev';
import {palmNook} from './palm-nook.js?v=0.1513.0-dev';
import {palmGardenBuild} from './palm-garden.js?v=0.1731.0-dev';
import {palmPlanter} from './palm-planter.js?v=0.1513.0-dev';
import {palmLawnSteps,raftKerb} from './palm-lawn.js?v=0.1489.0-dev';
import {loadPalmGateway} from './palm-gateway.js?v=0.1513.0-dev';
import {scrubArt} from './scrub-art.js?v=0.1513.0-dev';
import {palmGateActors} from './palm-gateway-actors.js?v=0.1517.0-dev&npc=1';
import {summitModelSteps,bowlJets,laceInlet} from './orange-bowl.js?v=0.1513.0-dev';
import {ridgeRock} from './canopy-ridge-rock.js?v=0.1513.0-dev';
import {archRock} from './canopy-arch-rock.js?v=0.1731.0-dev';
import {canopyPortal} from './canopy-portal.js?v=0.1513.0-dev';
import {canopyRimSteps,rimSection} from './canopy-rim.js?v=rim-profile-1636';
import {turnRock} from './canopy-turn-rock.js?v=0.1513.0-dev';
import {terraceRock} from './canopy-south-rock.js?v=0.1513.0-dev';
import {canyonFloor,socket as mineSocket} from './canyon-ridge.js?v=0.1731.0-dev';
import {canyonScenery} from './canyon-opening.js?v=0.1537.0-dev&canyon=4&departure=1';
import {canyonTown} from './canyon-town.js?v=0.1731.0-dev';
import {canyonGallery} from './canyon-gallery-view.js?v=0.1731.0-dev';
import {preserveTrialColor} from './lighting-trial.js';
import {pondVault} from './pond-vault.js?v=0.670.0-dev';
import {pondDrive,pondTerminalCasing,pondRelayDepth,pondLinkDepth,pondPanelDepth,pondFeedDepth} from './pond-terminal.js?v=0.1731.0-dev&pondDrive=2';
import {pondFrog} from './pond-frog.js?v=0.1158.0-dev&npc=1';
import {bendIsles,bendPlanting,pondGrowth,isleGrass,roundReeds,roundGateReeds,pondBounds} from './pond-isles.js?v=0.1731.0-dev';
import {wheelSkyline} from './wheel-skyline.js?v=0.1004.0-dev';
import {ridgeFlowers} from './ridge-flowers.js?v=0.1038.0-dev';
import {plazaCrown} from './plaza-crowns.js?v=0.1731.0-dev';
import {rimPlant} from './rim-plant.js?v=0.1513.0-dev';
import {gapBanks,BANK_CUT} from './gap-banks.js?v=0.1731.0-dev';
import {sipsRock} from './sips-rock.js?v=0.1513.0-dev';
import {fitSipsCounter} from './sips-counter.js?v=0.1442.0-dev';
import {sipsFoliage,flumeFoliage} from './sips-foliage.js?v=0.1513.0-dev';
import {liftFoliage} from './lift-foliage.js?v=0.1731.0-dev';
import {lagoonTrim} from './lagoon-trim.js?v=0.1731.0-dev';
import {bayDetail} from './bay-detail.js?v=0.1513.0-dev';
import {gaugeBoard} from './works-gauge-board.js?v=0.1513.0-dev';
import {worksEndWall,endWallLenses} from './works-end-wall.js?v=0.1731.0-dev';
import {worksBoothBase} from './works-booth-base.js?v=0.1731.0-dev';
import {worksEntryInterior} from './works-entry-interior.js?v=0.1731.0-dev&entry=1';
import {terraceBloom} from './terrace-bloom.js?v=0.1513.0-dev';
import {palmHorizon} from './palm-horizon.js?v=0.1513.0-dev';
import {beachStone} from './beach-stone.js?v=0.1513.0-dev';
import {trailStone} from './trail-stone.js?v=0.1513.0-dev';
import {canopyDepth} from './canopy-depth.js?v=0.1513.0-dev';
import {openingMontage} from './opening-montage.js?v=0.1731.0-dev&npc=1';
import {refuge,shutdown,masks,doorMark,chaseMark,chaseKinds,fountainActorMark,openingCableIds,openingDisconnectAt} from './opening-cuts.js?v=0.1537.0-dev&npc=1';
import {guestRings,fitSwimRing,palmRaft,palmStationView,returnBelt,safetyBand} from './palm-feed.js?v=0.1731.0-dev';
import {canopyBrick} from './canopy-brick.js?v=0.152.0-dev';
import {dryCanopy} from './dry-canopy.js?v=0.1731.0-dev';
import {gapPontoonView} from './summit-upper-view.js?v=0.1731.0-dev';
import {crossingFinish,mountLiftConduits,mountLiftPlanters,pondCoping,runoutFinish} from './palm-waterfront.js?v=0.1731.0-dev';
import {raftPanels,INSET} from './raft-panels.js?v=0.1731.0-dev';
import {RAFT_TREE,pavedBox,bankCore,raftTreeBed} from './raft-tree-bed.js?v=0.1513.0-dev';
import {staffGateRock} from './staff-gate-rock.js?v=0.1513.0-dev';
import {palmSteps} from './palm-steps.js?v=0.1513.0-dev';
import {dischargeCases} from './palm-boathouse.js?v=0.1731.0-dev';
import {palmReturnFrame} from './palm-return-frame.js?v=0.1513.0-dev';
import {palmTower,gardenWall} from './palm-tower.js?v=0.1731.0-dev';
import {palmDeck,palmDeckBed} from './palm-deck.js?v=0.1513.0-dev';
import {canopyGarden} from './canopy-garden.js?v=0.1513.0-dev';
import {plazaEdging} from './canopy-edge.js?v=0.1513.0-dev';
import {hubFlumeRock} from './hub-flume-rock.js?v=0.1513.0-dev';
import {canyonGateRock,fitCanyonBerm} from './canyon-gate-rock.js?v=0.1731.0-dev';
import {splashFollow} from './splash-follow.js?v=0.1731.0-dev';
import {gateBlades} from './splash-planting.js?v=0.1461.0-dev';
import {canopyUnderstory} from './canopy-understory.js?v=east-canopy-1635';
import {canopyView,waveBed} from './canopy-lod.js?v=0.1731.0-dev';
import {hubGarden} from './hub-garden.js?v=0.1513.0-dev';
import {fountainView as fountainWaterView,fountainArt} from './fountain-kit.js?v=0.1513.0-dev';
import {worksDaylight} from "./works-daylight.js?v=0.136.0-dev";
import {pondEntrance} from './pond-entrance.js?v=0.1731.0-dev';
import {pondBank} from './pond-bank.js?v=0.1731.0-dev';
import {leafFig,SOUTH_FIG} from './pond-fig.js?v=0.1731.0-dev';
import {terminalFig} from './pond-bark.js?v=0.1731.0-dev';
import {pondSouth} from './pond-south.js?v=0.1731.0-dev';
import {pondDivide} from './pond-divide.js?v=0.1731.0-dev';
import {pondArch} from './pond-arch.js?v=0.1731.0-dev';
import {pondNorthwest} from './pond-northwest.js?v=0.1731.0-dev';
import {pondNose} from './pond-nose.js?v=0.1731.0-dev';
import {leafIvy} from './pond-ivy.js?v=0.1731.0-dev';
import {shadeSpillway} from './spillway-foliage.js?v=0.1731.0-dev';
import {waveIvy} from './wave-ivy.js?v=0.1045.0-dev';
import {foodCourtReturn} from './food-court-return.js?v=0.1377.0-dev';
import {indexStaticStone,indexStaticStoneBatch,compactClippedStone,compactClippedStoneSteps,indexSettledShell,trimSettledTerrace,compactSettledDivide,indexSmallFixed,compactSettledTerrain} from './exact-static-index.js?v=0.1731.0-dev';
import {indexRaftHull} from './exact-raft-hull.js?v=0.925.0-dev';
import {tutorialGateView} from './tutorial-gate-view.js?v=0.1731.0-dev';
import {ticketForecourt,forecourtPaving} from './ticket-forecourt.js?v=0.1513.0-dev';
import {bowlShell} from './tutorial-bowl-view.js?v=0.1731.0-dev';
import {trainingMill} from './tutorial-mill-view.js?mill=2&v=0.1731.0-dev';
import {tutorialYardArt} from './tutorial-yard-art.js?v=0.1731.0-dev';
import {villageGuests} from './tutorial-village-guests.js?v=0.1517.0-dev&npc=1';
import {pressCasing,crusherDressing,crusherBushings} from './works-press-casing.js?v=0.1731.0-dev';
import {intakeHousing} from './works-intake-housing.js?v=0.1731.0-dev';
import {paintTutorialSign} from './tutorial-signs.js?v=0.1438.0-dev&mill=1';
import {palmRidgeSteps} from './palm-ridge.js?v=0.1731.0-dev';
import {palmWestBank} from './palm-west-bank.js?v=0.1513.0-dev';
import {guest,plazaGuests} from './plaza-guests.js?v=0.1517.0-dev&npc=1';
import {staffCrew} from './staff-crew.js?v=0.1517.0-dev&npc=1';
import {crowdView,viewCamera} from './crowd.js?v=0.1731.0-dev&npc=1';
import * as T from './vendor/three.module.min.js';
import {patrol} from './models.js?v=0.1731.0-dev';
import {group,part,box,rod,ring,ball,tube,paint,indexRigidModel,bake as bakeRigid} from './models.js?v=0.1731.0-dev';
import {flumeSteps,flumeFilmProfile,supplyView} from './demo.js?v=0.1731.0-dev';
import {palm} from './world.js?v=0.1731.0-dev';
import {terraceRelief,loadingBay,aroundBay} from './sun-ride.js?v=0.1731.0-dev';
import {sunWorks,sunRide} from './sun-works.js?v=0.1731.0-dev';



// These specific completed fixed meshes/cells were measured as sphere
// false positives at real park camera stops. A changed count opts out.
const measuredTightFixed=new Map([
  ['Turn_header',44292],
  ['Sun Wheel · fitted west wall sandstone',65082],
  ['Sun Wheel · fitted rear wall sandstone',58662],
  ['Sun Wheel · west wall planting',22578],
  ['Sun Wheel skyline foliage',20316],
  ['Food Court · upper sandstone relief',105612],
  ['Pond entrance · sandstone divider',36096],
  ['Food Court · paired continuous sandstone',186276],
  ['Sandstone · Palm planted cliffs and garden retaining ledges',44982],
  ['Sandstone · Canopy Court south perimeter bluffs',24948],
  ['Canopy terrace sandstone returns and coping',49056],
  ['GapWestStrata',35730],
  ['Summit rails 10,-2',30834],['Summit rails 7,-4',24531],
  ['Summit rails 8,-4',61752],['Summit rails 5,-2',22311],
  ['Palm rails 7,0',26409]
]);
function measuredTightMesh(m){
  if(!m?.isMesh||m.isSkinnedMesh||m.isInstancedMesh)return;
  const g=m.geometry,count=g.index?.count??g.attributes.position?.count;
  if(count===measuredTightFixed.get(m.name)&&count>0)
    tightStaticFrustum(m,m.userData.spatialCell!==undefined);
}

// A validated, permanent authored replacement no longer needs its baked
// procedural placeholder. Dispose only the uniquely merged geometry.
function retireBakedFallback(root,mesh){
  root.visible=false;
  root.removeFromParent();
  if(mesh?.parent===root)mesh.geometry.dispose();
  root.clear();
}

// Only for explicitly audited, permanently replaced trees: all of their
// child meshes were individually baked or created with unique geometry.
function retireOwnedArtTree(root){
  root.visible=false;root.removeFromParent();
  const owned=new Set();
  root.traverse(o=>{if(o.isMesh)owned.add(o.geometry)});
  for(const geometry of owned)geometry.dispose();
  root.clear();
}

// The grate shares the existing scenery draws. Store finish only on its
// fittings and keep the baseline Phong, stone and leaf lighting for the rest.
function finishRingGrate(mesh,sources){
  const g=mesh.geometry,values=new Uint8Array(g.attributes.position.count*2);
  let offset=0;
  for(const {geometry,userData:{ringGrateFinish:finish}} of sources){
    const count=geometry.index?.count??geometry.attributes.position.count;
    if(finish){
      const roughness=Math.round(255*finish[0]),metalness=Math.round(255*finish[1]);
      for(let i=offset;i<offset+count;i++){
        values[i*2]=roughness;
        values[i*2+1]=metalness;
      }
    }
    offset+=count;
  }
  if(g.index||offset*2!==values.length)return;
  g.setAttribute('ringGrateMR',new T.BufferAttribute(values,2,true));
  const material=mesh.material,prior=material.onBeforeCompile,key=material.customProgramCacheKey();
  material.customProgramCacheKey=()=>key+'|ring-grate-1';
  material.onBeforeCompile=function(shader,renderer){
    prior.call(this,shader,renderer);
    shader.vertexShader='attribute vec2 ringGrateMR; varying vec2 vRingGrateMR;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvRingGrateMR=ringGrateMR;');
    const chunk=shader.fragmentShader.replace('#include <lights_phong_pars_fragment>',T.ShaderChunk.lights_phong_pars_fragment);
    shader.fragmentShader='varying vec2 vRingGrateMR;\n'+chunk.replace(
      /#define RE_Direct[ \t]+RE_Direct_BlinnPhong/,
      `
      void ringGrateDirect(const in IncidentLight light, const in vec3 pos,
          const in vec3 N, const in vec3 V, const in vec3 coatNormal,
          const in BlinnPhongMaterial m, inout ReflectedLight result){
        if(vRingGrateMR.x==0.){
          RE_Direct_BlinnPhong(light,pos,N,V,coatNormal,m,result);
          return;
        }
        vec3 L=light.direction, H=normalize(L+V);
        float nl=saturate(dot(N,L)),nv=saturate(dot(N,V)),nh=saturate(dot(N,H));
        float a2=pow2(pow2(vRingGrateMR.x)),metal=vRingGrateMR.y;
        float visibility=.5/max(nl*sqrt(a2+(1.-a2)*nv*nv)+nv*sqrt(a2+(1.-a2)*nl*nl),EPSILON);
        float distribution=RECIPROCAL_PI*a2/pow2(1.+(a2-1.)*nh*nh);
        vec3 f0=mix(vec3(.04), m.diffuseColor, metal);
        vec3 f=F_Schlick(f0,1.,saturate(dot(V,H)));
        vec3 irradiance=nl*light.color;
        result.directDiffuse+=irradiance*BRDF_Lambert(m.diffuseColor*(1.-metal))*(1.-f);
        result.directSpecular+=irradiance*f*(visibility*distribution);
      }
      void ringGrateIndirect(const in vec3 irradiance, const in vec3 pos,
          const in vec3 N, const in vec3 V, const in vec3 coatNormal,
          const in BlinnPhongMaterial m, inout ReflectedLight result){
        if(vRingGrateMR.x==0.){
          RE_IndirectDiffuse_BlinnPhong(irradiance,pos,N,V,coatNormal,m,result);
          return;
        }
        result.indirectDiffuse+=irradiance*BRDF_Lambert(m.diffuseColor*(1.-vRingGrateMR.y));
      }
      #define RE_Direct ringGrateDirect
      `).replace(/#define RE_IndirectDiffuse[ \t]+RE_IndirectDiffuse_BlinnPhong/,
        '#define RE_IndirectDiffuse ringGrateIndirect');
  };
  const rigid=Symbol.for('joelbot.occlusionRigid');
  if(prior===T.Material.prototype.onBeforeCompile||prior[rigid])material.onBeforeCompile[rigid]=true;
}

// Only the verified immutable pairs of gates and dispatch signs may share
// their image source. Other signs can be individually painted after label().
const pairedLabelSources=new Map(),pairedLabelNames=new Set(["BLUE RUSH","SEAFOAM","PALM SLIDE","SERVICE & STAFF ONLY ↑"]);
function label(parent,text,x,y,z,w,h,bg='#134375',color='#fff6d9'){
  const key=pairedLabelNames.has(text)?JSON.stringify([text,bg,color]):null,shared=key&&pairedLabelSources.get(key);
  let map;
  if(shared){map=new T.CanvasTexture(shared.data);map.source=shared;}
  else{
    const image=document.createElement('canvas');image.width=512;image.height=112;
    const ctx=image.getContext('2d');
    if(bg){ctx.fillStyle=bg;ctx.fillRect(0,0,512,112)}
    else{ctx.shadowColor='#341c13';ctx.shadowOffsetY=4;ctx.shadowBlur=3}
    ctx.fillStyle=color;ctx.font='900 italic 60px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillText(text,256,54,486);
    map=new T.CanvasTexture(image);if(key)pairedLabelSources.set(key,map.source);
  }
  map.colorSpace=T.SRGBColorSpace;
  const panel=part(parent,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,side:T.DoubleSide}),x,y,z);
  if(!bg)panel.material.alphaTest=.42;
  panel.castShadow=false;return panel;
}


// v0.248 Palm River gateway beam: carved timber spanning the whole walking opening (z -3..5),
// resting on a post at each edge so nothing stands in the lane. Local +x faces the plaza.
function palmGateBeam(parent,x,zc,len,yaw){
  const g=group(parent,x,0,zc);
  g.rotation.y=yaw;
  const wood=0x7b4b28,dark=0x3d2a1c,H=1.75,Y=13.35,wide=.95;
  const face=(()=>{
    const w=1536,h=Math.round(w*H/len),c=document.createElement('canvas');c.width=w;c.height=h;
    const x2=c.getContext('2d'),grad=x2.createLinearGradient(0,0,0,h);
    grad.addColorStop(0,'#94622f');grad.addColorStop(.5,'#7f5028');grad.addColorStop(1,'#6a4122');
    x2.fillStyle=grad;x2.fillRect(0,0,w,h);
    // Long grain and plank joints.
    for(let i=0;i<70;i++){
      x2.strokeStyle=i%3?'rgba(60,34,16,.22)':'rgba(255,214,150,.12)';x2.lineWidth=1+i%3;
      const y=(i*53)%h;x2.beginPath();x2.moveTo(0,y);
      for(let t=0;t<=w;t+=96)x2.lineTo(t,y+Math.sin(t*.011+i)*3);x2.stroke();
    }
    x2.strokeStyle='#3a2212';x2.lineWidth=7;x2.strokeRect(16,14,w-32,h-28);
    x2.strokeStyle='rgba(255,224,170,.35)';x2.lineWidth=3;x2.strokeRect(25,23,w-50,h-46);
    // Carved lettering: dark relief, cream face, warm rim light.
    x2.textAlign='center';x2.textBaseline='middle';
    x2.font='italic 800 '+Math.round(h*.62)+'px Georgia,"Times New Roman",serif';
    const text='Palm River',cx=w/2,cy=h*.47;
    x2.lineJoin='round';x2.strokeStyle='#2f1b0d';x2.lineWidth=h*.075;x2.strokeText(text,cx+4,cy+7);
    x2.fillStyle='#f6e2ae';x2.fillText(text,cx,cy);
    x2.strokeStyle='#b8894c';x2.lineWidth=2;x2.strokeText(text,cx,cy);
    // Wave swash below the lettering.
    x2.strokeStyle='#2fb5ae';x2.lineWidth=h*.035;x2.lineCap='round';x2.beginPath();
    for(let t=-w*.2;t<=w*.2;t+=8)x2[t===-w*.2?'moveTo':'lineTo'](cx+t,h*.86+Math.sin(t*.035)*h*.035);x2.stroke();
    // Carved palm leaf at each end.
    for(const side of [-1,1]){
      const lx=cx+side*w*.43,ly=h*.5;
      for(let k=-2;k<=2;k++){
        x2.save();x2.translate(lx,ly);x2.rotate(side*(.2+k*.38)-Math.PI/2*0+(side<0?Math.PI:0));
        x2.fillStyle=['#1f6a3a','#2f8a42','#4f9d3a'][Math.abs(k)%3];x2.beginPath();
        x2.moveTo(0,0);x2.quadraticCurveTo(h*.16,-h*.16,h*.36,0);x2.quadraticCurveTo(h*.16,h*.14,0,0);x2.fill();x2.restore();
      }
    }
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    return new T.MeshPhongMaterial({map,shininess:12,specular:0x2a2018});
  })();
  box(g,wood,0,Y,0,wide,H,len);
  box(g,0x5a3720,0,Y+H/2+.07,0,wide+.16,.14,len+.1);
  box(g,0x5a3720,0,Y-H/2-.07,0,wide+.16,.14,len+.1);
  for(const sd of [-1,1]){
    const plane=part(g,new T.PlaneGeometry(len-.4,H-.12),face,sd*(wide/2+.012),Y,0);
    plane.rotation.y=sd>0?Math.PI/2:-Math.PI/2;plane.castShadow=false;
  }
  // Iron-banded ends sit over each edge post; the posts run into the sandstone footings.
  for(const sz of [-1,1]){
    const z=sz*(len/2-.35);
    box(g,dark,0,Y,z,wide+.22,H+.3,.34);
    box(g,0x6c5a46,0,Y,z+sz*.22,wide+.1,H+.1,.1);
    box(g,0x6a4122,0,(8+Y-H/2)/2,z-sz*.05,.62,Y-H/2-8,.62);
    box(g,dark,0,Y-H/2-.55,z-sz*.05,.74,.2,.74);
    // Knee brace from the post into the beam.
    const brace=box(g,0x5a3720,0,Y-H/2-.95,z-sz*.9,.34,.34,1.7);brace.rotation.x=sz*.78;
    // Warm lantern hung from the beam, a lit glass box with a halo.
    for(const sd of [-1,1]){
      const lz=z-sz*.22,lx=sd*(wide/2+.34);
      box(g,dark,lx,Y-H/2-.08,lz,.12,.12,.12);
      box(g,dark,lx,Y-H/2-.42,lz,.34,.07,.34);
      box(g,dark,lx,Y-H/2-1.1,lz,.34,.07,.34);
      const glass=box(g,0xffd27a,lx,Y-H/2-.76,lz,.26,.6,.26);
      glass.material=new T.MeshBasicMaterial({color:0xffd27a});
      const halo=ball(g,0xffc65a,lx,Y-H/2-.76,lz,.62);
      halo.material=new T.MeshBasicMaterial({color:0xffb347,transparent:true,opacity:.2,depthWrite:false});
      halo.castShadow=false;
    }
  }
  bake(g).castShadow=false;
  return g;
}

// The arcade sits on the 45 m plaza arc. A continuous return buries the
// backs of all three roofs in the stone crown, including during a slow load.
function promenade(parent,shop,y,backup,salvage,palm,kiosks){
  const backing=group(parent,0,y,0);
  const rim=new T.Shape();
  for(const r of [47.27,51.78]){
    for(let i=0;i<=24;i++){
      const a=(18.1+40.1*(r<50?i:24-i)/24)*Math.PI/180;
      const x=-r*Math.cos(a),z=8-r*Math.sin(a);
      if(i===0&&r<50)rim.moveTo(x,-z);else rim.lineTo(x,-z);
    }
  }
  rim.closePath();
  const web=new T.ExtrudeGeometry(rim,{depth:3.55,bevelEnabled:false});
  web.rotateX(-Math.PI/2);
  rockPart(part(backing,web,0xb67c55,0,7.46,0),ROCK.cut);
  const {rim:outline,cap}=shop.arcade;
  // Two courses, with a pocket in the lower one where the Palm outlet's barrel runs in under the crown.
  for(const [lid,lift] of outletCrown(outline,cap.base,cap.thickness,palm))
    rockPart(part(backing,lid,0xb67c55,0,cap.base-y+lift,0),ROCK.natural);
  // The north bank and the Palm Court wall have undercut ends. Lap the
  // return into both of them behind the lip, without moving the walkable cap.
  const top=cap.h-y;
  // Leave the plugs square inside the rounded stone. Rounding the cores
  // too would expose sky between the upper courses and below the coping.
  for(const [x,z,w,h,d] of [[-42.98,-65.67,12.4,6.3,.63],[-27.15,-64.85,12.05,2.48,1.05]]){
    const seal=new T.BoxGeometry(w,h,d).toNonIndexed();
    rockPart(part(backing,seal,0x956a4c,x,top+h*.5-.51,z),ROCK.natural);
  }

  // Bedding follows the two rock returns and dies into the flat cap.
  // The near-horizontal faces are cut as broad, broken wedges so the
  // grain doesn't stretch across the whole roof as one straight line.
  // Keep the broad faces below the game's landing marker at cap + .031.
  const bed=(color,lip,points)=>{
    const shape=new T.Shape(points.map(([x,z])=>new T.Vector2(x,-z)));
    const g=new T.ExtrudeGeometry(shape,{depth:.19,bevelSegments:1,bevelSize:.11,bevelThickness:.056});
    g.rotateX(-Math.PI/2);
    rockPart(part(backing,g,color,0,top+lip-.246,0),ROCK.natural);
  };
  bed(0xd49e76,.022,[[-48.88,-64.9],[-21.66,-64.26],[-21.68,-59.3],[-24.64,-59.9],
    [-28.5,-57.45],[-34.8,-56.3],[-35.71,-56.96],[-43,-52.99],[-48.85,-51.62]]);
  bed(0xa87052,.015,[[-48.91,-50.69],[-43.62,-52.32],[-37.3,-55.23],[-34.67,-55.2],
    [-29.38,-55.97],[-26.9,-54.64],[-31,-51.85],[-33.47,-51.2],[-36,-49.2],
    [-42.94,-46.88],[-47.87,-42.1],[-48.85,-42.3]]);
  bed(0xce9c79,.019,[[-48.83,-39.34],[-43.4,-45.43],[-34.7,-48.34],[-29.17,-51.61],
    [-26.86,-51.29],[-21.73,-55],[-21.68,-45.29],[-25.12,-44.18],[-29,-44.95],
    [-39.97,-39.31],[-41.88,-39.38],[-48.87,-34.52]]);
  bed(0xb47752,.017,[[-48.9,-30.2],[-42.42,-35.36],[-40.13,-35.1],[-29.03,-43.06],
    [-26.07,-42.68],[-23.56,-43.93],[-21.67,-43.5],[-21.81,-39.29],[-26.8,-36.88],
    [-34.3,-31.29],[-39.2,-26.6],[-44.44,-19.37],[-48.75,-12.55]]);

  // Shallow stepped returns. Higher shoulders sit up against solid rock.
  function course(x,z,w,d,rise,angle,tint=0xc6926e){
    const m=box(backing,tint,x,top+rise*.5-.23,z,w,rise+.46,d);
    m.rotation.y=angle;rockPart(m,ROCK.natural);
  }
  for(const ledge of [
    [-45.7,-64.62,7.3,2.17,.55,.057],[-41.61,-64.21,4.3,2.54,.29,-.25],[-38.72,-64.64,5.35,1.76,.81,-.08],
    [-35.2,-64.35,4.6,1.53,1.25,-.15],[-29.7,-64.1,8.75,1.61,.75,.032],
    [-23.86,-63.55,5.37,2.37,.61,-.28],[-21.72,-57.66,1.68,11.4,.72,.02],
    [-22.04,-49.24,2.44,8.58,.36,-.085],[-21.68,-43.25,1.68,6.5,.95,.112],
    [-23.21,-40.08,6.7,3.4,.64,.49],[-28.78,-36.19,7.86,2.56,.33,.55],
    [-34.6,-32.02,8.89,2.49,.29,.69],[-39.9,-26.36,9.57,2.39,.32,.87],
    [-44.8,-19.18,8.78,2.78,.51,1.07],[-48.64,-30,1.58,14.67,.38,.034],
    [-48.26,-41.56,2.31,10.54,.36,-.038],[-48.48,-54.06,2.21,17.62,.52,.026],
    [-46,-61.35,6.95,3.47,.165,.32,0xb47e59],[-43.28,-60.09,3.37,2.14,.109,-.2],
    [-23.67,-52.64,4.37,6.27,.19,-.198,0xae7658],[-25.71,-54.87,2.5,2.25,.118,.43],
    [-47.03,-37.81,4.09,7.7,.216,-.417],[-44.7,-36.17,3.86,3.06,.118,.22,0xa57655],
    [-37.65,-32.14,6.17,3.87,.17,.66,0x9b7159],[-34.31,-34.59,3.82,1.73,.137,.55],
    [-22.36,-46.47,2.95,5.83,.87,-.095],[-21.99,-55.21,2.27,5.95,1.29,.106]
  ])course(...ledge);
  for(const [i,site] of shop.row.entries()){
    const [x,z]=site.point(0,-2.90);
    const top=[9.17,8.67,9.12][i];
    box(backing,[0x153f54,0x9a3b24,0x115968][i],x,(top+7.48)/2,z,site.w-.04,top-7.48,.92).rotation.y=site.angle;
    box(backing,0xffe0ac,x,top,z,site.w+.03,.15,1.02).rotation.y=site.angle;
  }
  bake(backing,'Shop crown backing');
  parkAsset('Promenade',asset=>{
    for(const name of ['Joinery','Canvas','Hardware','Lanterns','Garden']){
      const m=asset.getObjectByName(name);
      if(!m?.isMesh||!m.geometry.attributes.color)throw Error('Incomplete arcade: '+name);
      m.castShadow=name==='Joinery'||name==='Canvas';
    }
    asset.position.y=y;
    const joinery=asset.getObjectByName('Joinery'),p=joinery.geometry.attributes.position;
    // The kit puts ten thin wood-grain strokes on each old panel. Seat
    // them on the remaining low boards, clear of the recessed displays.
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),h=p.getY(i),z=p.getZ(i);
      if(h<.6||h>4.2)continue;
      for(const site of shop.neighbours){
        const u=site.u(x,z);
        if(Math.abs(u)>2.285&&Math.abs(u)<3.975&&Math.abs(site.v(x,z)-.086)<.001){
          const [a,b]=site.point(u,-.004);
          p.setXYZ(i,a,.12+.17*h,b);
          break;
        }
      }
    }
    kiosks.joinery(joinery);
    salvage.bindTrim(joinery);
    const garden=asset.getObjectByName('Garden'),layered=authoredSandstone('Promenade',garden);
    if(layered)stoneSkin(garden,layered,'Hub storefront layered crown and shoulders',undefined,.54);
    parent.add(asset);
    retireOwnedArtTree(backup);
  },'0.418.0-dev');  // v0.418: rim palm fronds carry smoothed half-leaf normals
}

// Local +Z faces the fountain. Leave a four-unit entrance between the displays.
function swimSupplies(parent,shop,y,backup,shopLiner){
  const trim=group(backup,shop.x,y,shop.z);
  trim.rotation.y=shop.angle;
  const g=group(parent,shop.x,y,shop.z);
  g.rotation.y=shop.angle;
  const blue=0x104660,deep=0x14314b,aqua=0x0fb5b1,honey=0xd79046,wood=0x9f562e,
    light=0xfff0cf,sun=0xffbf32,red=0xf46244;
  box(g,blue,0,6.98,-3.77,10,4,5.26);
  box(g,light,0,5.05,-.56,10,.14,1.16);
  box(g,0x258682,0,2.52,-6.1,10,5.1,.6);
  for(let i=-8;i<=8;i++)box(g,i%2?0xf6ce8e:0xeabd7d,i*.58,.008,-2.4,.575,.016,7.98);
  for(const side of [-1,1]){
    // Meet the timber front at z=-.5 instead of drawing over its x=±5
    // face. Keep the tan side's back at -6.4 and the full height/width.
    const wall=box(g,0xf2c783,side*4.75,2.5,-3.45,.5,5,5.9);
    if(side<0){
      // Separate only the exterior plane. Keep the entire changing-room liner.
      const geo=wall.geometry.clone(),ix=geo.index,keep=[];
      for(let j=0;j<ix.count;j+=3)if(geo.attributes.normal.getX(ix.getX(j))>-.99)
        keep.push(ix.getX(j),ix.getX(j+1),ix.getX(j+2));
      geo.clearGroups();geo.setIndex(keep);wall.geometry=geo;
      shopLiner.position.copy(g.position);shopLiner.rotation.copy(g.rotation);
      part(shopLiner,new T.PlaneGeometry(5.9,5),0xf2c783,-5,2.5,-3.45).rotation.y=-Math.PI/2;
    }
    box(g,wood,side*3.56,2.5,-.25,2.88,5,.5);
    for(let i=0;i<7;i++)box(g,i%2?honey:0xde9d54,side*(2.33+i*.4),2.42,.025,.38,4.78,.08);
    for(const u of [2.16,4.86]){
      box(g,wood,side*u,2.5,.11,.28,5,.28);
      box(g,light,side*u,.32,.12,.39,.64,.39);
      box(g,sun,side*u,4.65,.11,.42,.34,.42);
    }
    // One life ring each side; dressSwimShop hangs the crossed fins above it.
    ring(g,red,side*3.52,1.35,.25,.67,.18);
    for(const t of [-1,1])box(g,light,side*3.52+t*.67,1.35,.26,.39,.28,.4);
    box(g,honey,side*1.96,1.99,-5.72,.17,4,.17);
    for(let i=0;i<5;i++)rod(g,i%2?0xc7423d:red,side*(1.42+.096*i),1.91,-5.58,.096,3.75);
  }
  // Recessed changing booth and floor target.
  box(g,blue,0,1.92,-5.76,3.96,3.84,.13);
  for(let i=-5;i<=5;i++)box(g,i%2?0x15677b:0x196e7f,i*.26,1.88,-5.68,.257,3.74,.06);
  box(g,honey,0,3.88,-5.59,4.18,.19,.25);
  rod(g,0x135581,0,.024,-4,1.36,.018);
  ring(g,light,0,.04,-4,1.21,.036).rotation.x=Math.PI/2;
  // Crown and striped, scalloped valance.
  for(let i=-10;i<=10;i++){
    const x=i*.47,c=i%2?aqua:light;
    box(trim,c,x,4.95,.84,.47,.14,1.98).rotation.x=.21;
    box(trim,c,x,4.57,1.79,.47,.38,.13);
    rod(trim,c,x,4.4,1.79,.235,.13).rotation.x=Math.PI/2;
    const h=8.01+.83*Math.cos(x*.65);
    box(trim,blue,x,(5+h)/2,-.51,.475,h-5,1.25);
    box(trim,light,x,h,.13,.51,.25,.37).rotation.z=-.48*Math.sin(x*.65);
    box(trim,aqua,x,h-.25,.16,.5,.21,.32).rotation.z=-.48*Math.sin(x*.65);
  }
  label(g,'SWIM SUPPLIES',0,6.34,.16,7.96,1.53,null);
  for(const side of [-1,1])ring(g,sun,side*.41,7.58,.26,.36,.091);
  box(g,sun,.98,7.91,.25,.15,.89,.16);
  box(g,red,.98,8.33,.25,.2,.22,.2);
  // Shelving, stock and fitting-room finishes share this bake and its one draw.
  dressSwimShop(g);
  bake(trim);const bakedSwimStoreFront=bake(g);
  timberFinish(bakedSwimStoreFront,'swim');
  if(bakedSwimStoreFront?.geometry.attributes.position.count===59343)indexStaticStone(bakedSwimStoreFront);
}

// The two counter windows share Swim Supplies' curved cornice and timber
// trim. The central aisles remain open to the promenade.
function resortRow(parent,shop,y,backup){
  const vanilla=0xffefc8,oak=0xc58146,wood=0x844628,sun=0xffbb23,ink=0x123b52,
    coral=0xed5433,aqua=0x0fb5b1,leaf=0x77be3f;
  const scoop=new T.SphereGeometry(1,10,7);
  function round(g,c,x,y,z,w,h=w,d=w){part(g,scoop,c,x,y,z).scale.set(w,h,d)}
  // Keep the counter and each shelving unit independently culled.
  function packFixture(fixture){
    const mesh=bake(fixture);
    mesh.material.shininess=48;
    mesh.material.specular.setHex(0x474747);return mesh;
  }
  // A shop window between the existing door stile and lantern post.
  // Set the joinery 9 cm into the wall. Even the proudest strokes of
  // grain sit behind the collision face when the camera arm retracts.
  function displayCase(g,side,gift,paint){
    const x=side*3.13,datum=-.09,navy=0x102f40,brass=0xf8b654,copper=0xbf6532;
    function bar(c,u,y,z,w,h,d,r=0){box(g,c,x+u,y,datum+z,w,h,d).rotation.z=r}
    box(g,paint,side*3.42,2.26,-.43,2.7,4.52,.06);
    // Stop the outer return at the back of the lantern post. Both have
    // an inside edge at |u| = 3.975, visible from the doorway.
    for(const [l,r,front] of [[2.07,2.285,0],[3.975,4.77,-.23]])
      box(g,paint,side*(l+r)/2,2.26,(front-.4)/2,r-l,4.52,.4+front);
    bar(paint,0,.45,-.155,1.69,.90,.31);
    bar(paint,0,4.19,-.155,1.69,.66,.31);
    for(let k=-2;k<=2;k++){
      bar(k%2?oak:wood,k*.34,.4675,.04,.33,.865,.08);
      bar(k%2?oak:wood,k*.34,4.0925,.04,.33,.465,.08);
    }

    // Paired contours make the rolled head, turned metal and board rails.
    // Keep colour breaks on shared edges. All strips feed the same bake.
    const surfaces=new Map();
    function strip(c,a,b,loop=false){
      if(!surfaces.has(c))surfaces.set(c,{p:[],idx:[]});
      const {p,idx}=surfaces.get(c),n=a.length,start=p.length/3;
      for(const v of a)p.push(...v);
      for(const v of b)p.push(...v);
      for(let j=0;j<(loop?n:n-1);j++){
        const l=start+j,r=start+(j+1)%n;
        idx.push(l,r,l+n,r,r+n,l+n);
      }
    }
    function arch(w,base,top,rise,z){
      const p=[[-w,base,z],[w,base,z]];
      for(let j=0;j<=10;j++){
        const a=Math.PI*j/10;
        p.push([w*Math.cos(a),top+rise*Math.sin(a),z]);
      }
      return p;
    }
    const rim=arch(.776,.948,3.41,.397,.074),lip=arch(.722,1.002,3.38,.36,.074),
      inner=arch(.666,1.059,3.35,.331,-.009),liner=arch(.666,1.059,3.35,.331,-.30);
    strip(wood,arch(.845,.9,3.86,0,0),rim,true);
    strip(brass,rim,lip,true);
    strip(gift?0x28aca9:0xec7341,lip,inner,true);
    strip(gift?ink:0x623125,inner,liner,true);
    bar(gift?0x175d6a:0x633930,0,2.38,-.305,1.69,2.96,.01);

    if(gift){
      // Echo the pinstriped boards on the rear rack. Splay the noses,
      // seat the tails in brass shoes and cant the bands across the grain.
      const color=side<0?coral:sun;
      function rail(y,w,slope){
        const u=(y-2.35)*side*.105;
        return [[-w,-.215],[-w*.96,-.117],[-w*.82,-.069],[-.017,-.046],
          [.017,-.046],[w*.82,-.069],[w*.96,-.117],[w,-.215]]
          .map(([dx,z])=>[u+dx,y+slope*dx,z]);
      }
      let prev=rail(1.15,.19,0);
      for(const [y,w,c] of [[1.27,.273,color],[1.64,.36,color],[1.74,.38,vanilla],
        [1.87,.40,aqua],[2.68,.39,color],[2.83,.367,vanilla],[2.92,.35,aqua],
        [3.22,.264,color],[3.40,.154,color],[3.485,.061,color],[3.50,.03,vanilla]]){
        const row=rail(y,w,y>1.5&&y<3?side*.24:0);
        strip(c,prev.slice(0,4),row.slice(0,4));strip(c,prev.slice(4),row.slice(4));
        strip(vanilla,prev.slice(3,5),row.slice(3,5));
        prev=row;
      }
      strip(color,prev.slice(0,4),prev.slice(4).reverse());
      bar(wood,0,2.33,-.2575,1.13,.13,.085);
      for(const s of [-1,1])bar(brass,s*.5,2.33,-.199,.067,.067,.032);
      bar(copper,-side*.126,1.1045,-.138,.54,.091,.324);
      bar(brass,-side*.126,1.185,-.011,.54,.07,.07);
    }else{
      // Crimped collars tie the enamel reservoir to the sill and gauge.
      const teal=0x18b9bf;
      bar(copper,0,1.105,-.116,.146,.092,.13);
      bar(copper,0,2.433,-.116,.146,.068,.13);
      for(const y of [1.1855,2.3645])bar(brass,0,y,-.116,.239,.069,.205);
      function tank(y,w,z){
        return Array.from({length:13},(_,j)=>{
          const a=Math.PI*j/6;
          return [-w*Math.cos(a),y,-.116+z*Math.sin(a)];
        });
      }
      let prev=tank(1.22,.108,.097);
      for(const [y,w,z,c] of [[1.30,.31,.135,ink],[1.41,.355,.164,teal],
        [1.43,.38,.182,copper],[1.50,.38,.182,brass],[1.52,.356,.164,ink],
        [2.04,.356,.164,teal],[2.06,.38,.182,copper],[2.13,.38,.182,brass],
        [2.15,.355,.164,ink],[2.25,.31,.135,teal],[2.33,.108,.097,ink]]){
        const row=tank(y,w,z);
        if(y===2.04){
          // Shaded enamel and a single narrow catchlight under the awning.
          for(const [lo,hi,tint] of [[0,1,0x0b858e],[1,2,0x50caca],[2,5,teal],[5,12,0x0d929c]])
            strip(tint,prev.slice(lo,hi+1),row.slice(lo,hi+1));
        }else strip(c,prev,row);
        prev=row;
      }
      const cy=2.97;
      function bezel(r,z){
        return Array.from({length:24},(_,j)=>{
          const a=j*Math.PI/12;
          return [r*Math.cos(a),cy+r*Math.sin(a),z];
        });
      }
      const collar=bezel(.52,-.065),edge=bezel(.485,.008),face=bezel(.402,.008);
      strip(copper,bezel(.52,-.30),collar,true);
      strip(brass,collar,edge,true);strip(sun,edge,face,true);
      strip(ink,face,bezel(.39,-.036),true);
      part(g,new T.CircleGeometry(.39,24),vanilla,x,cy,datum-.036);
      for(let j=-4;j<=4;j++){
        const a=j*.49;
        part(g,new T.PlaneGeometry(.034,j%2?.053:.101),j>2?coral:navy,
          x+.31*Math.sin(a),cy+.31*Math.cos(a),datum-.031).rotation.z=-a;
      }
      const a=side<0?.78:-.36;
      bar(coral,.101*Math.sin(a),cy+.101*Math.cos(a),-.012,.05,.38,.022,-a);
      part(g,new T.CylinderGeometry(.072,.072,.055,12),ink,x,cy,datum+.012).rotation.x=Math.PI/2;
    }
    for(const [color,{p,idx}] of surfaces){
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
      geo.setIndex(idx);geo.computeVertexNormals();
      part(g,geo,color,x,0,datum);
    }
  }
  for(const [i,{x,z,w,height,angle}] of shop.neighbours.entries()){
    const g=group(parent,x,y,z),a=i?aqua:coral,b=i?0x11758a:0xb44522;
    const trim=group(backup,x,y,z);
    trim.rotation.y=g.rotation.y=angle;
    // Keep the retail fronts on the original arc. Floors overlap the
    // promenade slightly so there is no lip at the sliding doors.
    box(g,b,0,6.14,-3.12,w,3.18,6.16);
    if(!i)box(g,0xb34733,0,2.28,-5.95,w,4.56,.5);
    box(g,vanilla,0,4.53,-3,w,.08,6.08);
    for(let n=-8;n<=8;n++)box(g,n%2?0xf6d6a5:0xe9c58c,n*.552,.023,-2.88,.547,.04,6.14);
    for(const side of [-1,1]){
      box(g,vanilla,side*4.54,2.27,-3,.57,4.55,6.1);
      displayCase(g,side,i===1,a);
      box(g,wood,side*2.17,2.24,.01,.19,4.48,.24);
      box(g,ink,side*1.9,4.42,-2.96,.45,.14,3.45);
      box(g,0xffef99,side*1.9,4.325,-2.96,.34,.06,3.27);
      box(g,sun,side*4.22,1.18,-3,.09,.18,5.48);
    }
    for(const s of [-1,1]){
      box(g,oak,s*4.41,2.67,-1.53,.84,5.34,3.06);
      box(g,wood,s*4.13,2.45,-.07,.31,4.9,.32);
      box(g,vanilla,s*4.34,.43,-.06,1,.86,.42);
      for(const h of [1,4.31])box(g,sun,4.14*s,h,.18,.4,.11,.22);
      box(g,wood,s*4.38,4.62,-.24,1.08,.4,1.12);
      rod(trim,sun,s*4.4,3.18,.19,.18,.52);
      for(const h of [2.89,3.48])rod(trim,ink,s*4.4,h,.19,.24,.12);
    }
    // Sloping stripes with scalloped ends, below a two-tone wave roof.
    for(let j=-10;j<=10;j++){
      const dx=w/21,u=j*dx,h=height-.68+.68*Math.cos(j*Math.PI/10);
      box(trim,b,u,(4.6+h)/2,-1.52,dx+.002,h-4.6,3.12);
      for(const [dy,c,d] of [[-.32,vanilla,.47],[-.08,a,3.62]]){
        box(trim,c,u,h+dy,d>1?-1.44:.19,dx+.04,.26,d).rotation.z=-.43*Math.sin(j*Math.PI/10);
      }
      const stripe=j%2?vanilla:a;
      box(trim,stripe,u,4.76,.77,dx+.004,.14,1.85).rotation.x=.26;
      box(trim,stripe,u,4.36,1.64,dx,.32,.14);
      rod(trim,stripe,u,4.23,1.64,dx/2,.14).rotation.x=Math.PI/2;
    }
    label(g,i?'SOUVENIRS':'UPGRADES',0,6.09,.09,7.62,1.58,null);
    if(i){
      // Seat the high traverse column on the curved roof.
      rod(g,ink,-2.72,height-.48,-.29,.48,.98,.22);
      rod(g,sun,-2.72,height-.06,-.29,.5,.16);
      box(g,0x0c5964,0,7.64,.3,1.49,1.05,.49);
      box(g,sun,0,7.64,.56,.22,1.05,.12);
      box(g,sun,0,8.07,.34,1.63,.19,.59);
      for(const s of [-1,1])ring(g,sun,.25*s,8.32,.41,.215,.068).scale.x=1.26;
      // Striped mini longboards on the back wall beside the gift rack.
      for(const [x,color,h] of [[2.61,coral,1.36],[3.12,sun,1.17]]){
        round(g,color,x,1.91,-5.635,.243,h,.065);
        box(g,vanilla,x,1.91,-5.568,.05,1.68*h,.018);
        for(const j of [-1,1]){
          box(g,aqua,x,1.91+j*.43*h,-5.562,.408,.116,.022).rotation.z=.24;
          box(g,vanilla,x,1.91+j*.43*h+.1,-5.562,.37,.035,.022).rotation.z=.24;
        }
      }
      let rackTemplate;
      for(const side of [-1,1]){
        const {throat}=shop.arcade;
        box(g,0x187685,side*(w/2+throat)/2,2.28,-5.95,w/2-throat,4.56,.5);
        box(g,ink,side*throat,2.26,-5.67,.19,4.52,.17);
        box(g,oak,side*(throat+.12),2.26,-5.62,.09,4.52,.12);
        for(const h of [.24,4.18])box(g,sun,side*throat,h,-5.56,.24,.16,.13);
        const rack=group(g,side*4.22,0,-3.02);rack.rotation.y=-side*Math.PI/2;
        // The two racks have identical local merchandise and shelves.
        // Retain distinct materials and local transforms.
        if(rackTemplate)part(rack,rackTemplate.geometry,rackTemplate.material.clone());
        else{
        box(rack,wood,0,1.85,0,4.6,3.7,.12);
        for(let j=0;j<3;j++){
          const h=.43+j*1.1;
          box(rack,oak,0,h,.37,4.67,.16,.76);
          for(let k=-2;k<=2;k++){
            const u=k*.83,col=[coral,sun,aqua][(j+k+3)%3];
            if(j===1){
              round(rack,col,u,h+.41,.38,.323,.32,.3);
              box(rack,ink,u,h+.42,.67,.45,.21,.12);
              for(const t of [-1,1])box(rack,vanilla,u+.093*t,h+.43,.74,.046,.105,.04);
            }else{
              box(rack,col,u,h+.37,.38,.56,.56,.54);
              box(rack,vanilla,u,h+.38,.66,.088,.56,.06);
              box(rack,vanilla,u,h+.58,.38,.62,.093,.61);
            }
          }
        }
        rackTemplate=packFixture(rack);
        }
      }
    }else{
      const bar=group(g,0,0,-4.1);
      for(let j=-11;j<=11;j++)box(bar,j%2?oak:0xd69851,j*.345,.87,-.26,.33,1.36,.48);
      box(bar,vanilla,0,1.6,-.48,8.15,.19,1.48);
      box(bar,wood,0,.23,-.12,8.16,.35,.34);
      packFixture(bar);
    }
    bake(trim).castShadow=false;
    const bakedResortStoreFront=bake(g);bakedResortStoreFront.castShadow=false;
    if(bakedResortStoreFront.geometry.attributes.position.count===12252)indexStaticStone(bakedResortStoreFront);
    else if(bakedResortStoreFront.geometry.attributes.position.count===10920)indexRigidModel(bakedResortStoreFront.geometry,10920);
    timberFinish(bakedResortStoreFront,'resort');
  }
}

// Broken sandstone shelves following the northwest arc. All foliage stays
// in the static batch, with no extra leaf materials or shadow casters.
function shopGarden(parent,shop,y,palmFallback,backup){
  const beds=group(parent,0,y,0),corner=group(palmFallback,0,y,0);
  const crown=group(backup,0,y,0);
  let g=crown;
  let seed=134;
  const random=()=>((seed=seed*16807%2147483647)/2147483647);
  const stone=[0xb58564,0xc09170,0xd1a67c,0xa67b5e,0xe0ba8e];
  const green=[0x177251,0x469937,0x8bc439,0x639f24,0x216c38];
  function shelf(x,h,z,w,r,d,c){
    const geo=new T.CylinderGeometry(1,1,1,9,4),p=geo.attributes.position;
    const skew=random()*.19-.09;
    for(let i=0;i<p.count;i++){
      const a=p.getX(i),b=p.getY(i),f=p.getZ(i);
      const bevel=Math.abs(b)>.4?.83:1;
      p.setXYZ(i,a*w*bevel+b*skew,r*(Math.sign(b)*(Math.abs(b)>.4?.5:Math.abs(b)*1.51)+skew*a+.036*f),d*f*bevel);
    }
    geo.computeVertexNormals();
    rockPart(part(g,geo,c,x,h,z),ROCK.natural).rotation.y=random()*.63;
  }
  function clump(x,h,z,s,n,flower=false){
    for(let k=0;k<n;k++){
      const a=2.4*k,r=s*(.13+.54*random()),b=s*(.37+random()*.26);
      const m=part(g,new T.IcosahedronGeometry(1,0),green[(k+1)%5],x+Math.cos(a)*r,h+s*random()*.32,z+Math.sin(a)*r);
      m.scale.set(b,b*.84,b);m.rotation.y=a;
    }
    if(flower)for(let j=-1;j<=1;j++){
      const u=x+j*s*.46,v=h+s*(.6+.2*random()),t=z+s*.4;
      for(let k=0;k<5;k++){
        const a=k*1.257;
        part(g,new T.IcosahedronGeometry(.158*s,0),j?0xff5942:0xffb821,u+.14*s*Math.cos(a),v+.14*s*Math.sin(a),t);
      }
      part(g,new T.IcosahedronGeometry(.105*s,0),0xffe168,u,v,t+.12*s);
    }
  }
  function vine(x,h,z,len){
    for(let k=0;k<len;k++){
      const m=part(g,new T.IcosahedronGeometry(.25-.009*k,0),green[(k+1)%4],x+.12*(k%2),h-k*.24,z+.1*Math.sin(k));
      m.scale.y=1.42;m.rotation.z=k%2?.53:-.53;
    }
  }
  // Crown behind the three roofs. Taller palms stay below the orange ride.
  for(let k=0;k<14;k++){
    const a=(18+k*3.34)*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
    const top=12.4+random()*2.5,x=-49.7*c,z=8-49.7*s-(k===0?1.35:0);
    shelf(x,10.98,z,3.43,3.5,3.52,stone[k%4]);
    shelf(x,top-1.64,z,3.28,3.54,3.29,stone[(k+2)%5]);
    clump(x,top+.26,z,2.2,8);
    const lip=10.25+.48*Math.cos(k*1.6);
    clump(x+c*3.32,lip,z+s*3.32,1.5,9,k%2===0);
    for(let n=-1;n<=1;n++){
      const u=x+c*3.56+n*s*.34,v=z+s*3.56-n*c*.34;
      if(k%3!==1&&k!==2)vine(u,lip,v,3+Math.floor(random()*4));
    }
    clump(x+c*2.28,top-.38,z+s*2.28,1.55,7,k%3===1);
    if(k%2===0)vine(x+c*3.12,top-.54,z+s*3.12,7+k%6);
    if([1,4,8,12].includes(k)){
      const h=top+2.55+random()*1.3;
      rod(g,0x99603d,x,h-1.88,z,.135,4.1,.28);
      for(let j=0;j<9;j++){
        const turn=j*2.4,frond=part(g,new T.SphereGeometry(1,7,4),green[(j+1)%4],x+1.17*Math.cos(turn),h+.33*Math.sin(j*2),z+1.17*Math.sin(turn));
        frond.rotation.order='YXZ';frond.rotation.y=-turn;frond.rotation.z=.45*Math.sin(j*2);
        frond.scale.set(1.84,.21,.62);
      }
    }
  }
  // Narrow shoulders at each shop join, outside the r=43 guest circuit.
  for(const [i,[x,z,w,d]] of shop.shoulders.entries()){
    for(let k=0;k<5;k++){
      // Keep the original low shoulders and Palm corner. The kit fits
      // only the upper courses between the curved roof edges.
      g=i===0?corner:k<3?beds:crown;
      const h=1.4+k*2.36;
      shelf(x,h,z,w,2.86,d,stone[(k+2)%5]);
      if(k===1||k===3){
        clump(x+w*.57,h+1.25,z+d*.63,.96,9,true);
        vine(x+w*.73,h+1.2,z+d*.76,8);
      }
    }
    clump(x,11.87,z,1.4,7);
    g=i===0?corner:beds;
    for(let j=0;j<3;j++){
      const a=j*.64;
      clump(x+w*Math.cos(a),.34,z+d*Math.sin(a),.72,6,j===0);
    }
    clump(x+w*.57,.68,z+d*.58,1.05,9,true);
    for(let j=0;j<8;j++){
      const m=part(g,new T.SphereGeometry(1,5,4),green[j%5],x+w*.73,.55,z+d*.7);
      m.scale.set(.16,.82+random()*.58,.08);m.rotation.set(.66+random()*.53,j*2.4,0,'YXZ');
    }
  }
  bake(crown,'Storefront relief and plants').castShadow=false;
  const bedMesh=bake(beds);bedMesh.castShadow=false;
  if(bedMesh.geometry.attributes.position.count===22716){bedMesh.userData.fixedDetailIndex=true;indexSmallFixed(bedMesh);}
  bake(corner,'Storefront relief and plants').castShadow=false;
}

// Fan stairs above the Wave Pool. Work along the rail (+u) and out over
// the sandstone (+v). Each bed feeds the ordinary opaque Canopy detail bake.
function waveOverlook(dec,ground,x,y,z,nx,nz){
  const start=dec.children.length;
  const pigments=new Map(),leafTones=[0x125c41,0x18734b,0x258541,0x459d3b,0x70b437,0x9bca44];
  const point=(u,h,v)=>new T.Vector3(x+nz*u+nx*v,y+h,z-nx*u+nz*v);
  const sin=Math.sin,cos=Math.cos,burial=.21;
  function rootAt(u){
    const p=point(u,0,-.18);
    p.y=ground(p.x,p.z)-burial;
    return p;
  }
  // A folded leaf. Two full shoulders, swept margins and a nodding
  // tip. Give the underside its own normals in the front-sided bake.
  function blade(color,root,run,side,bow,sweep){
    if(!pigments.has(color))pigments.set(color,{p:[],i:[]});
    const {p,i}=pigments.get(color),base=p.length/3;
    const fold=run.clone().cross(side).normalize().multiplyScalar(.27*side.length());
    p.push(root.x,root.y,root.z);
    for(const t of [.32,.71]){
      const rib=root.clone().addScaledVector(run,t).addScaledVector(bow,4*t*(1-t)).addScaledVector(side,sweep*t*t);
      for(const sign of [-1,0,1]){
        const q=rib.clone().addScaledVector(side,sign*(t<.5?1:.81)).addScaledVector(fold,Math.abs(sign));
        p.push(q.x,q.y,q.z);
      }
    }
    const tip=root.clone().add(run).addScaledVector(side,sweep);
    p.push(tip.x,tip.y,tip.z);
    for(const j of [0,1,2,0,2,3,1,4,2,4,5,2,2,5,6,2,6,3,4,7,5,5,7,6])i.push(base+j);
  }
  function leaf(tone,u,du,h,v,width,arch,twist){
    // On the angled return by the first jet, fan along the rail so
    // the high side of the banked flume keeps its clear corridor.
    const bend=nx<0;
    if(bend&&v>0){
      v*=(du>0&&h>0) ? .48 : .68;
      du*=1.12;
    }
    const root=rootAt(u),dv=v+.18,dh=y+h-root.y;
    const run=new T.Vector3(nz*du+nx*dv,dh,-nx*du+nz*dv);
    // Keep upright leaves from folding back on themselves near the tip.
    const out=bend ? .26 : .46;
    const bow=new T.Vector3(out*nx,1,out*nz).multiplyScalar(arch);
    const lift=bow.dot(run)/run.lengthSq();
    if(lift>.19)bow.addScaledVector(run,.19-lift);
    const side=new T.Vector3(run.z,0,-run.x).normalize().multiplyScalar(width);
    side.applyAxisAngle(run.clone().normalize(),twist);
    blade(leafTones[tone],root,run,side,bow,twist*.65);
  }
  function finish(){
    for(const [color,{p,i}] of pigments){
      const geo=new T.BufferGeometry(),n=p.length/3;
      geo.setAttribute('position',new T.Float32BufferAttribute(p.concat(p),3));
      geo.setIndex(i.concat(i.map(j=>j+n).reverse()));
      geo.computeVertexNormals();
      part(dec,geo,color);
    }
    for(let i=start;i<dec.children.length;i++)dec.children[i].userData.wavePlant=true;
  }
  // Low fans between posts. Bury the two bases independently on the grade.
  function verge(length){
    for(const side of [-1,1]){
      const u=side*length*.21,h=rootAt(u).y+burial-y;
      for(let j=0;j<7;j++){
        const a=x*2.6+side*1.8+j*2.4,w=sin(3.7*a),rise=j/6;
        if(j<2)leaf(j+1,u,.69*cos(a),h-1.58+.45*w,1.84+.22*w,.32,.66,.26*sin(a));
        else leaf(1+(j%3)+(w>.4),u,cos(a)*(.74-.36*rise),h+.29+.68*rise+.12*w,
          sin(a)*.32+.01,.27+.045*w,.22,.36*cos(a*1.7));
      }
    }
    finish();
  }
  function flower(root,head,color,r,a){
    const axis=new T.Vector3(.42*cos(a),.8,.59*sin(a)).normalize();
    const side=new T.Vector3(axis.y,-axis.x,0).normalize(),stem=head.clone().sub(root);
    const stalk=part(dec,new T.CylinderGeometry(.018,.031,stem.length(),5,1,true),leafTones[2]);
    stalk.position.lerpVectors(root,head,.5);
    stalk.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),stem.normalize());
    for(let k=0;k<5;k++){
      const dir=side.clone().applyAxisAngle(axis,a+k*Math.PI*.4);
      blade(color,head,dir.clone().multiplyScalar(r).addScaledVector(axis,.32*r),
        dir.cross(axis).multiplyScalar(.48*r),axis.clone().multiplyScalar(.23*r),.28);
    }
    part(dec,new T.IcosahedronGeometry(.32*r),0xffdc55,...head.clone().addScaledVector(axis,.27*r).toArray());
  }
  function crown(s,bloom,rnd){
    // Keep gardenShape's angle, flower decision and four height draws in
    // sequence. The damp seam below and every later vine share this stream.
    const phase=rnd()*6.28,color=bloom||(rnd()<.47?(rnd()<.5?0xf84956:0xff8c17):0);
    const heights=color ? [rnd(),rnd(),rnd(),rnd()] : [];
    // Long leaves spill over the lip, overlapping the existing five runners.
    for(let j=0;j<10;j++){
      const a=j*2.4+phase,w=sin(a*3.1),u=(j<8?j-3.5:j===8?-3:3)*.31*s;
      const drop=j<8?2.63+.42*w:1.65+.39*w;
      leaf(j<8?j%2:1+j%3,.74*u,.84*u+.34*cos(a),-drop-.14,
        .33+(1.17+.36*sin(a))*s,.30+.05*w,.72,.29*cos(a));
    }
    // Outer arching blades, then two offset fans of brighter new growth.
    for(let j=0;j<26;j++){
      const a=phase+j*2.4,w=sin(3.3*a),high=j>=17,low=j<10;
      const turn=low?j*.338+.04+.09*w:a;
      const reach=(low ? 1.72 : high ? 1.05 : 1.62)*s,side=high ? (j%2 ? 1 : -1) : 0;
      const h=low ? .24+.29*w : high ? 1.84+.29*w : 1.23+.32*w;
      const depth=low ? .28+1.84*sin(turn) : high ? .96+.89*sin(turn) : .8+1.08*sin(turn);
      const width=(low ? .32 : high ? .37 : .305)*s+.045*w;
      leaf((low?0:high?3:1)+(j%3),side*.41*s,cos(turn)*reach,s*h-.12,
        depth,width,low ? .8 : high ? .27 : .60,.46*sin(a*1.7));
    }
    if(color)for(let j=0;j<2;j++){
      const u=(j ? -.54 : .55)*s,v=(j||nx<0 ? .79 : 1.04)+.37*sin(phase+3*j);
      flower(rootAt(u*.47),point(u,(1.59+.31*heights[j])*s,v),
        color,(.17+.065*heights[j+2])*s,phase+j*2.7);
    }
    finish();
  }
  return {verge,crown};
}

// Shallow planted rock faces follow the plaza retaining wall. Each run
// bakes separately so a camera facing one side can discard the others.
function* plazaBluffs(parent,outline,y,rim,oldBay,runoutOld,canyon,ticketRock,jambBackup){
  let seed=140;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  const sand=[0xb9815b,0xca976c,0xd7a97d,0xb78766,0xe0b485];
  const greens=[0x135e48,0x208555,0x51a441,0x88bd33,0xbbd943];
  const leaf=new T.OctahedronGeometry(1),pebble=new T.IcosahedronGeometry(1),crown=new T.SphereGeometry(1,7,5);
  // The terrace has a low ceiling. Keep clear of its lift notch, both
  // gate jambs, the food counter and the open water at the flume mouths.
  const cap=r=>[r*Math.cos(66*Math.PI/180),8+r*Math.sin(66*Math.PI/180)];
  for(const [start,end,count,covered,line,base=0,profile] of [[28,60,6,true],[74,80,1,false],
      [100,125,5,false],[148,161,4,false],[162,167,2,false],[180,182,1,false],[242,249,2,false],
      // Forward edges of the two square ticket walls and the lintel over
      // the hub pool. The lowest lintel rock stays above the full opening.
      [0,1,1,false,[[13,51],[7.45,51]]],
      [0,1,1,false,[[-14.1,51],[-18.2,51]]],
      [0,1,3,false,[[-49,18.5],[-49,9.5]],7.65],
      // v0.250: north jamb rock sits north of the Filter Works frame (was 14..15.5, inside the opening edge).
      [12.2,13.7,1,true],
      // Beach shoulders only. Leave the active waterfall and its lip exposed.
      [0,1,3,true,[rim[0],rim[1]],0,'shore'],
      [0,1,2,true,[rim[14],rim[15]],0,'shore'],
      [0,1,2,true,[rim[15],rim[16]],0,'shore'],
      // Shallow relief against the radial wall above the lift stop.
      [0,1,4,true,[cap(70.8),cap(50.2)],0,'lift'],
      // Inside the east ticket wall. Start beyond the sign post and run
      // back past the spawn camera. Keep this last to preserve earlier seeds.
      [0,1,5,false,[[7,56.8],[7,82]],0,'ticket']]){
    yield;
    const lift=profile==='lift',shore=profile==='shore',bridgeFoot=shore&&line?.[0]===rim[0];
    const inBay=start===28||start===12.2||line?.[0]===rim[15]||line?.[0]===rim[14];
    // Only the four old flume outcrops and their seeded crowns. Keep their
    // exact seed consumption and bake outside the permanent plaza shell.
    const batch=group(start===148&&end===161?jambBackup:start===100||start===74||profile==='ticket'||line?.[0][1]===51?ticketRock:
      base===7.65||start===162||start===180?runoutOld:inBay?oldBay:parent,0,lift?20:y,0);
    const sips=start===242&&end===249&&!line,retire=sips?group(parent,0,y,0):null;
    const point=t=>{
      if(line)return line[0].map((v,k)=>v+t*(line[1][k]-v));
      const i=Math.floor(t),a=outline[i],b=outline[i+1];
      return [a[0]+(b[0]-a[0])*(t-i),a[1]+(b[1]-a[1])*(t-i)];
    };
    for(let i=0;i<count;i++){
      yield;
      const delta=(end-start)/count;
      const [ax,az]=point(start+i*delta),[bx,bz]=point(start+(i+1)*delta);
      const len=Math.hypot(bx-ax,bz-az),tx=(bx-ax)/len,tz=(bz-az)/len;
      const yaw=Math.atan2(-tz,tx);
      // Local +Z faces into the plaza.
      function piece(geo,col,u,h,v,w,r,d){
        // Advance the same seeded run without placing the three former crowns.
        if(base===7.65)return new T.Object3D();
        if(profile){
          // Keep even the tallest leaves below the catwalk soffit.
          if(shore){h=h*.8+.4;r*=.8;}
          const relief=profile==='ticket' ? (h<3.6 ? .10 : .33)
            : lift ? .28 : (h<1.2 ? .2 : .49);
          v=(shore?.57:0)+v*relief;
          d*=relief;
          if(lift){h*=.74;r*=.74;}
        }
        if(bridgeFoot&&sand.includes(col))return new T.Object3D(); // the continuous photographed sandstone face now owns this visual frontage
        const X=(ax+bx)/2+tx*u-tz*v,Z=(az+bz)/2+tz*u+tx*v;
        const m=part(retire&&sand.includes(col)?retire:batch,geo,col,X,h,Z);
        const excluded=canyon&&canyon.along(X,Z)>38&&Math.abs(canyon.across(X,Z))<17.2;
        if(!excluded&&sand.includes(col))rockPart(m,shore?ROCK.wet:ROCK.natural);
        m.rotation.order='YXZ';m.rotation.y=yaw;m.scale.set(w,r,d);return m;
      }
      function bed(u,h,v,size,bloom){
        for(let k=0;k<7;k++){
          const t=k*2.4,f=size*(.28+.21*rand());
          piece(pebble,greens[1+k%3],u+size*.62*Math.cos(t),h+size*rand()*.28,v+.26*size*Math.sin(t),f,f*.84,f);
        }
        for(let k=-2;k<=2;k++){
          const m=piece(leaf,greens[2+(k+2)%3],u+.22*k*size,h+.36*size,v+.18,.12*size,.64*size,.12*size);
          m.rotation.z=-k*.52;m.rotation.x=.38;
        }
        if(bloom)for(let j=-1;j<=1;j++){
          const a=u+.44*j*size,b=h+size*(.38+rand()*.25);
          for(let k=0;k<5;k++)piece(pebble,j?0xff5742:0xffb315,a+.13*Math.cos(k*1.257),b+.13*Math.sin(k*1.257),v+.39,.115,.115,.084);
          piece(pebble,0xffec7b,a,b,v+.49,.083,.083,.064);
        }
      }
      const top=shore?11.65+rand()*.33:covered?10.45+rand()*.34:12.1+rand()*2.05;
      const cuts=base?[base,10.2,top]:[-.35,1.6+rand()*2,4.4+rand()*2.1,top-1.65-rand()*1.78,top];
      for(let j=0;j<cuts.length-1;j++){
        const lo=cuts[j],hi=cuts[j+1],depth=1.22+rand()*(j?.88:.28);
        const geo=new T.CylinderGeometry(1,1,1,9,3),pos=geo.attributes.position;
        const lean=rand()*.29-.145;
        for(let k=0;k<pos.count;k++){
          const x=pos.getX(k),h=pos.getY(k),z=pos.getZ(k);
          const bevel=Math.abs(h)>.4?.73:1;
          pos.setXYZ(k,x*bevel+lean*h,Math.sign(h)*(Math.abs(h)>.4?.5:.295)+lean*x+.025*z,z*bevel);
        }
        geo.computeVertexNormals();
        piece(geo,sand[(j+i+Math.floor(rand()*3))%5],(rand()-.5)*len*.24,(hi+lo)/2,-.93,len*(.63+rand()*.22),hi-lo+.51,depth);
        if(j>0){
          const u=(rand()-.5)*len*.7;
          piece(pebble,sand[(i+j+1)%5],u,lo,.34,len*.42,.48+rand()*.42,.72);
          for(let k=0;k<4;k++){
            const r=.42+.47*rand();
            piece(pebble,greens[k],u+(k-1.5)*.46,lo+.42+rand()*.3,.73,r,r*.72,r*.68);
          }
        }
      }
      if(!base){
        bed(-.12*len,.22,.33,.76+rand()*.48,i%2===0);
        for(let k=0;k<4;k++){
          const r=.5+rand()*.72;
          piece(pebble,k===1?0x277447:sand[k],len*(k-1.5)*.235,.43,.17,r,r*(.76+rand()),r*.73);
        }
      }
      const ledge=cuts[base?1:i%2+1],side=(i%2?.24:-.24)*len;
      bed(side,ledge+.48,.96,1.23,i%3!==1);
      for(let j=0;j<3;j++){
        const n=4+Math.floor(rand()*9),h=j===2?ledge:top-.14;
        for(let k=0;k<n;k++){
          const r=.255*(1-.6*k/n);
          piece(leaf,greens[1+(k+j)%3],(j===2?side:.3*j)+.095*Math.sin(k*2),h-k*.235,1.02,r,r*1.45,r*.74).rotation.z=k%2?.48:-.54;
        }
      }
      bed(0,top-.29,.28,covered?.76:1.36,false);
      if(!covered){
        for(let k=0;k<5;k++){
          const r=.86+rand()*.81;
          piece(crown,greens[k%4],(k-2)*len*.18,top+.3+rand(),-1.36+rand(),r,r*.78,r);
        }
        if(i%3===0&&start!==180&&!base&&profile!=='ticket'){
          const h=top+3.35+rand()*1.4;
          piece(new T.CylinderGeometry(.14,.26,1,7),0x98623d,0,(top+h)/2,-1,1,h-top+.35,1);
          for(let k=0;k<10;k++){
            const a=k*2.4;
            const frond=piece(crown,greens[1+k%4],1.23*Math.cos(a),h+.36*Math.sin(k*2),-1+1.23*Math.sin(a),1.84,.24,.63);
            frond.rotation.y-=a;frond.rotation.z=.46*Math.sin(k*2);
          }
        }
      }
    }
    if(base===7.65){batch.removeFromParent();continue}
    yield;if(sips)sipsFoliage(batch,greens);
    yield;if(start===148)flumeFoliage(batch,greens);
    const liftDelta=lift?liftFoliage(batch,greens):0;
    yield;const ledges=bake(batch,shore?'Wave Pool beach and under-water shoulders':lift?'Lift terrace exposed ledges':'Plaza planted rock face');
    ledges.castShadow=false;
    if(sips)ledges.material.specular?.setHex(0x0b0e08);
    const bakedLedgeVertexCount=ledges.geometry.attributes.position.count;
    if(sips&&bakedLedgeVertexCount===47796){ledges.userData.exactTightFixture='Plaza sips ledges';tightStaticFrustum(ledges);}
    if(!shore&&((lift&&bakedLedgeVertexCount-liftDelta===31344)||(!lift&&([31224,34800].includes(bakedLedgeVertexCount)||(sips&&bakedLedgeVertexCount===47796)))))indexStaticStone(ledges);
    if(retire){
      // The seeded rocks only keep the planting where it was. The fitted face replaces them.
      retire.removeFromParent();retire.clear();
      sipsRock(parent,y);
    }
  }
}

// The maintenance court uses the original solid faces. All the trim joins the
// static colour batch. Keep the lift throat and the three moving lanes open.
function serviceBanks(g,H,O){
  const c=H.chute,mid=(c.z0+c.z1)/2,span=c.z1-c.z0;
  const blue=0x203952,rib=0x41637a,ink=0x142a40,teal=0x238886,gold=0xffb622,cream=0xffefd3;
  function vent(x,y,z,w){
    box(g,blue,x,y,z,w,1.12,.12);
    box(g,ink,x,y,z+.07,w-.16,.96,.04);
    for(let j=-2;j<=2;j++)box(g,rib,x,y+j*.17,z+.11,w-.23,.08,.1).rotation.x=.32;
    for(const t of [-1,1])box(g,blue,x+t*w*.23,y,z+.17,.055,.96,.045);
  }
  function lamp(x,y,z){
    box(g,ink,x,y,z,.91,.45,.19);
    box(g,0xffd477,x,y,z+.11,.75,.27,.09);
    for(const dx of [-.23,0,.23])box(g,blue,x+dx,y,z+.17,.038,.32,.04);
    box(g,blue,x,y+.23,z+.08,1,.08,.33);
  }
  // Concrete aprons cut to the two bank footprints, with inset joints.
  for(const bank of [H.near,H.far]){
    const x=bank.x-O,z=bank.z,w=bank.w/10,d=bank.d/2;
    for(let i=0;i<10;i++)for(let j=0;j<2;j++){
      const u=x+(i-4.5)*w,v=z+(j-.5)*d;
      pavedBox(g,[0xc9b69f,0xd0bda8,0xc6b29c][(i*7+j)%3],u,bank.h+.008,v,w,.01,d);
      box(g,0x958574,u-w/2+.014,bank.h+.016,v,.028,.006,d);
    }
    box(g,0x958574,x,bank.h+.016,z,bank.w,.006,.04);
    const edge=bank===H.near?c.z1+.42:c.z0-.42;
    box(g,gold,x,bank.h+.019,edge,bank.w,.007,.1);
  }
  raftTreeBed(g);
  // Return the paved bank behind the cable socket, leaving a four-unit shaft.
  for(const b of H.serviceApron){
    const x=b.x-O;
    box(g,0x918573,x,11.72,b.z,b.w,.54,b.d);
    if(b.d>5){
      for(const side of [-1,1])box(g,0xc9b69f,x,11.972,b.z+side*b.d/4,2.973,.081,b.d/2-.026);
      box(g,gold,x,12.019,c.z0-.42,3,.007,.1);
      continue;
    }
    const cuts=[x-b.w/2,...[-121,-118,-115,-109,-106,-103,-100].filter(u=>Math.abs(x-u)<b.w/2),x+b.w/2];
    for(let i=1;i<cuts.length;i++)
      box(g,[0xc9b69f,0xd0bda8,0xc6b29c][i%3],(cuts[i]+cuts[i-1])/2,11.972,b.z,cuts[i]-cuts[i-1]-.026,.081,3.974);
    box(g,0x958574,x,12.013,-45,b.w,.014,.035);
  }
  // Visual pit only. Keep the slab below the low cab's full collision bed.
  // The bank closes the front. Return the apron sides and inset terrace down to the slab.
  const L=H.lift,lx=L.x-O,pit=L.low-L.thickness-.1;
  box(g,0xc6b29c,lx,pit-.2,L.z,L.w+.4,.4,L.d+.4);
  for(const side of [-1,1])
    box(g,0x918573,lx+side*(L.w/2+.1),pit+.275,L.z,.2,.55,L.d);
  box(g,0x918573,lx,(pit+L.low)/2,L.z-L.d/2-INSET/2,L.w+.4,L.low-pit,INSET);
  for(const z of [-48.88,-47,-45.12])rod(g,blue,-123.91,12.57,z,.074,1.14);
  for(const y of [12.57,13.12])rod(g,gold,-123.91,y,-47,.064,3.88).rotation.x=Math.PI/2;
  // Both original staff barrier returns carry the intake panels on. The planting sits on the crest.
  for(const [x,z,len,yaw] of [[-97,-47,4,-Math.PI/2],[-98.5,-49,3,0]]){
    const a=group(g,x,0,z);a.rotation.y=yaw;
    // Core behind the panels, closed to just over the terrace paving.
    box(a,0xb39c80,0,14.06,-INSET-.025,len,16.12,.05);
    for(let i=0;i<18;i++){
      const leaf=part(a,new T.IcosahedronGeometry(1,0),[0x286248,0x79a936,0x3f853e][i%3],len*((i+.5)/18-.5),22.61,-.14+.09*Math.sin(i*2));
      leaf.scale.set(.17,.27+.14*Math.sin(i*7),.16);leaf.rotation.z=.98*Math.cos(i*4);
    }
    bake(a);
  }
  const face=H.terrace.z+H.terrace.d/2,pockets=[],conduits=[];
  for(const side of [-1,1]){
    const w=(H.terrace.w-H.lift.w)/2,x=H.lift.x-O+side*(2+w/2);
    // High pockets on the outer ends leave the outlet and the lift approach free.
    pockets.push(x+side*3.9);
    vent(x+side*1.4,19.1,face+.11,3.1);
    lamp(x-side*3.3,16,face+.18);
    box(g,blue,x-side*3.3,18.88,face+.13,.075,5.34,.09);
    const riser=x-side*1.48;
    // Retain the original sun silhouette independently of the visible fittings.
    const old=new T.Group();
    rod(old,gold,riser,15.25,face+.19,.09,6.5);
    rod(old,gold,riser+side*.68,18.5,face+.19,.09,1.5).rotation.z=Math.PI/2;
    for(const y of [12.6,15.25,18.15])rod(old,blue,riser,y,face+.19,.134,.19);
    conduits.push({x:riser,side,legacy:bakeRigid(old).geometry});
  }
  // Amber coping runs along the two low casings. The access signs stay
  // on the bank side, clear of the fixed ribs and of the raft mouths.
  for(const [a,b] of [[c.feed.x1,c.feed.x1+3.4],[H.grates[1].x-O-1.7,c.outlet.x1]]){
    const x=(a+b)/2,w=b-a;
    box(g,blue,x,17.9,mid,w+.14,.2,span+.16);
    for(let j=0;j<w-.3;j+=.46)box(g,rib,a+.24+j,18.025,mid,.075,.05,span);
    for(const z of [c.z0,c.z1])box(g,0x91a0ab,x,18.04,z,w+.12,.1,.19);
    box(g,gold,x,17.69,mid,w+.1,.13,span+.11);
    for(const dir of [-1,1]){
      const z=mid+dir*span/2;
      box(g,teal,x,15.07,z+dir*.028,w,1.18,.055);
      box(g,cream,x,15.84,z+dir*.028,w,.15,.055);
      for(let k=0;k<w-.25;k+=.53)box(g,rib,a+.16+k,16.81,z+dir*.06,.09,1.56,.12);
      for(const dx of [-1,1])box(g,blue,x+dx*(w/2-.09),14.99,z+dir*.07,.18,5.42,.14);
      if(dir>0){
        vent(x,16.77,z+.11,Math.min(3.15,w-.8));
        lamp(x,15.2,z+.12);
      }
    }
  }
  for(const dir of [-1,1]){
    const x=dir===-1?c.feed.x1:c.outlet.x1;
    if(dir===-1)for(const lane of c.lanes){
      box(g,ink,x-.015,10.1,lane.z,.03,6.4,c.pitch-.24);
      box(g,blue,x-.035,13.34,lane.z,.07,.18,c.pitch-.08);
    }
    for(let i=0;i<31;i++)box(g,rib,x+dir*.048,16.56,c.z0+.18+i*(span-.36)/30,.095,2.08,.085);
    box(g,blue,x+dir*.054,15.38,mid,.108,.28,span);
    box(g,gold,x+dir*.06,15.28,mid,.13,.085,span);
    for(const lane of c.lanes){
      box(g,ink,x+dir*.11,16.35,lane.z,.13,.46,1.52);
      box(g,0xffda84,x+dir*.185,16.35,lane.z,.05,.24,1.25);
      for(const dz of [-.4,0,.4])box(g,blue,x+dir*.22,16.35,lane.z+dz,.045,.3,.05);
    }
  }
  // Flanged cover guides mounted *outside* the bank rails.
  for(const s of [-1,1])for(const u of [.1,.5,.9]){
    const x=c.feed.x0+u*(c.feed.x1-c.feed.x0),z=mid+s*(span/2+.25),y=c.coverAt(x)-.52;
    box(g,blue,x,(12+y)/2,z,.42,y-12,.09);
    for(const [r,d,col] of [[.39,0,blue],[.31,.07,gold],[.18,.14,rib],[.1,.2,cream]])
      rod(g,col,x,y,z+s*d,r,.11).rotation.x=Math.PI/2;
  }
  return {pockets,face,conduits};
}

// Open steel grating: long bars along the length, dark cross-bearers. The raft chute's roller cover
// and the Filter Works drain both use it.
function grating(parent,length,width,steel,mergeFixed=false){
  const bars=[];
  for(let i=0;i<=30;i++)bars.push(box(parent,i%10?0xb7c4ca:steel,0,-.055,width*(i/30-.5),length,.075,i%10?.045:.095));
  for(let i=0;i<=10;i++)bars.push(box(parent,i%5?0x738999:0x4a6074,length*(i/10-.5),-.04,0,i%5?.055:.12,.08,width));
  // This particular stationary roller cover is one small opaque object.
  // Preserve each of its four original materials and every individual bar.
  if(!mergeFixed)return;
  const groups=new Map(),ready=[];
  for(const m of bars){
    m.updateMatrix();
    const list=groups.get(m.material)??[];list.push(m);groups.set(m.material,list);
  }
  for(const [mat,list] of groups){
    const parts=list.map(m=>m.geometry.clone().applyMatrix4(m.matrix));
    const geo=mergeGeometries(parts,false);for(const g of parts)g.dispose();
    if(!geo){for(const m of ready)m.geometry.dispose();return}
    const mesh=new T.Mesh(geo,mat);mesh.castShadow=list[0].castShadow;mesh.receiveShadow=list[0].receiveShadow;
    mesh.name='Raft cover steel';ready.push(mesh);
  }
  parent.add(...ready);
  // The original boxes share their source geometry: detach, don't dispose it.
  for(const bar of bars)bar.removeFromParent();
}

// One folded ridge behind the entrance walls. The west-facing strata dry out
// toward Canyon. Keep the low west toes south of the existing flume at z62.
function entranceRidge(live,g){
  const verts=[],colors=[],shade=new T.Color();
  const wet=[0x56745e,0x6a8068,0x586d66,0x798577,0x49685b,0x63834b];
  const dry=[0xb16a42,0xd78e56,0x97523b,0xc67949,0xebbd84,0xa75f3a];
  let seed=113;
  const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
  function crag(x,z,base,top,rx,rz,lean,spill=false){
    const N=9,phase=rnd(),flutes=Array.from({length:N},()=>.77+.23*rnd());
    let prev;
    for(const [j,[u,r]] of [[0,1],[.32,.88],[.36,.78],[.62,.69],[.66,.59],[.86,.45],[.9,.37],[1,.21],[1.01,0]].entries()){
      const row=flutes.map((f,i)=>{
        const a=phase+i*2*Math.PI/N,k=r*f*(.91+.09*rnd());
        const px=x+lean*u+rx*k*Math.cos(a),pz=z+rz*k*Math.sin(a);
        // Keep the ticket corridor, beside-path flume and full plaza lawn free.
        // Recess the ticket buttress behind the outer market corner.
        // The two spill shelves keep their original footprint.
        const cut=x>1&&!spill?Math.min(8+2.44*px,8+Math.sqrt(Math.max(0,74*74-px*px))):0;
        return [x<0?Math.min(-15,px):x>1?Math.max(9,px):x===1?Math.min(29,px):px,
          base+(top-base)*(u+.032*Math.sin(2*a+u)),x>1?Math.min(83,Math.max(56,pz,cut)):x===1&&px>4?Math.max(95,pz):Math.min(90.8,pz)]; // West crags stop at the gate wall.
      });
      if(prev)for(let i=0;i<N;i++){
        const n=(i+1)%N,a=prev[i],b=row[i],c=row[n],d=prev[n];
        const desert=x<-15&&(d[2]-a[2]>.15||a[0]+d[0]<-55);
        const pal=desert?dry:wet;
        shade.set(pal[j===4?4:j===2||j===6?(desert?1:5):Math.floor(rnd()*4)]).multiplyScalar(.85+.24*rnd());
        for(const v of j===8?[a,b,d]:[a,b,d,b,c,d]){
          verts.push(...v);colors.push(shade.r,shade.g,shade.b);
        }
      }
      // Sloped undercut behind the high ledges, clear of the entry tube.
      if(!prev&&base>0){
        let upper=row;
        for(const y of [17,0]){
          const foot=row.map(([a,,b])=>[a,y,Math.max(68,b+3)]);
          for(let i=0;i<N;i++){
            const n=(i+1)%N;
            verts.push(...foot[i],...upper[i],...upper[n],...foot[i],...upper[n],...foot[n]);
            for(let k=0;k<6;k++)colors.push(.28,.135,.07);
          }
          upper=foot;
        }
      }
      prev=row;
    }
  }
  // The arena and its gate wall now stand where the lane's backdrop crag was. Draw its
  // numbers so every other crag keeps its shape, but none of its stone.
  crag(1,97,0,36,36,12,2);verts.length=colors.length=0;
  for(const side of [-1,1]){
    const west=side<0,x=west?-27:22,z=west?80:75,h=west?60:48;
    crag(x,z,0,h,west?16:18,14,side*2);
    for(let i=0;i<13;i++){
      const a=i*2.4,r=6+rnd()*5;
      crag(x+Math.cos(a)*r,z+Math.sin(a)*r*.74,0,h-7-rnd()*20,5+rnd()*3,5.6,-Math.cos(a)*3);
    }
    // Buttresses above each retaining wall, leaving the middle open.
    if(west){
      crag(-28,74,0,37,13,8,0);
      crag(-25,68,20,41,9,8,-1);
    }else for(let i=0;i<7;i++)crag(x+i*3-7,64+rnd()*4,0,h*.6+rnd()*9-i,6,8,2);
  }
  crag(-21,66,20,48,8,9,-3);
  crag(-19,60,20,34,7,7,-1);
  crag(-18,56,20,23,6,5,-1);
  // A spring steps down three mossy shelves, well above the ticket path.
  crag(18,69,0,41,8,8,1,true);
  for(const [x,y,z,r] of [[18,34,64,5],[17,28,61,5],[16,21,58,6]]){
    crag(x,z+2,0,y,r+2,6,0,true);
    crag(x,z,0,y-.15,r+1,4,0,true);
    ball(g,0x668c42,x,y,z,r,.85,3.4);
    ball(g,0x42c6c9,x,y+.68,z,r*.65,.36,2.5);
    for(let i=0;i<6;i++)ball(g,0x498447,x+Math.cos(i*1.1)*r,y+.6,z+Math.sin(i*1.1)*2,1.35,.85,1.12);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.computeVertexNormals();
  const ridge=part(live,geo,new T.MeshLambertMaterial({vertexColors:true}));
  ridge.castShadow=false;
  stoneSkin(ridge,ROCK.high,'Fallback · Splash face of Divide only',divideRainFace,.51,true);
}

// Two lips on the ticket ridge, sharing a translucent curtain and one impact batch.
function ridgeSpill(live){
  const image=document.createElement('canvas');image.width=128;image.height=256;
  const ctx=image.getContext('2d');
  let seed=116;
  const rand=()=>(seed=seed*16807%2147483647)/2147483647;
  for(let x=0;x<128;x++){
    const edge=Math.min(1,x/12,(127-x)/12);
    const strand=edge*(.81+.14*Math.cos(x*.38)+.05*Math.sin(x*.9));
    ctx.fillStyle='#66cfe1';ctx.globalAlpha=strand*(.64+.23*rand());ctx.fillRect(x,0,1,256);
    for(let i=0;i<8;i++){
      const y=rand()*256,h=4+rand()*45;
      ctx.fillStyle=i%3?'#cbfaff':'#ffffff';ctx.globalAlpha=strand*(.12+.63*rand());
      for(const v of [y,y-256])ctx.fillRect(x,v,1.6,h);
    }
  }
  const flow=new T.CanvasTexture(image);flow.colorSpace=T.SRGBColorSpace;flow.wrapT=T.RepeatWrapping;
  const vertices=[],uv=[],indices=[],drops=[[18,34,64,6],[17,28,61,7]];
  for(const [x,y,z,h] of drops){
    // Rows are equally spaced in travel time. The lip initially rolls outward,
    // then gravity stretches each streak on the way to the next pool.
    for(let j=0;j<=18;j++){
      const t=j/18,f=t*t,reach=1-Math.pow(1-t,5);
      for(let i=0;i<=18;i++){
        const k=vertices.length/3,u=i/18-.5;
        vertices.push(x+u*(3.92+.42*f)-f+.08*Math.sin(u*17+t*4),
          y+1.11-(h+.26)*f+.05*Math.sin(25*u)+.49*Math.sin(Math.PI*reach),
          z-1.48-2.27*reach-.09*t+.09*Math.cos(u*22+t*2));
        uv.push(u+.5,1-t*h/6+z*.19);
        if(i&&j)indices.push(k-20,k-19,k,k-20,k,k-1);
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(indices);
  const mat=new T.MeshBasicMaterial({map:flow,transparent:true,depthWrite:false,side:T.DoubleSide});
  mat.forceSinglePass=true;
  const foam=new T.InstancedMesh(new T.SphereGeometry(1,7,5),new T.MeshBasicMaterial(),40);
  const axis=new T.Object3D(),white=new T.Color(0xe2ffff),blue=new T.Color(0x94e7ef);
  foam.boundingSphere=new T.Sphere(new T.Vector3(16.5,26,59),8);
  foam.instanceMatrix.setUsage(T.DynamicDrawUsage);
  for(let i=0;i<40;i++)foam.setColorAt(i,i%3?white:blue);
  const curtain=new T.Mesh(geo,mat);curtain.name='Ticket ridge spill';
  live.add(curtain,foam);
  return time=>{
    flow.offset.y=time*.89%1;
    for(let i=0;i<40;i++){
      const tier=drops[i<20?0:1],j=i%20,a=i*2.4;
      const x=tier[0]-1,y=tier[1]-tier[3]+1,z=tier[2]-3.84;
      if(j<8){
        const r=.39+.06*Math.sin(time*6+a);
        axis.position.set(x+(j-3.5)*.48,y+.04,z+.15*Math.sin(a));
        axis.scale.set(r,.44*r,r);
      }else{
        const f=(time*1.61+i*.618)%1,r=.079*(1-.68*f);
        axis.position.set(x+1.73*Math.cos(a)+.37*f*Math.sin(a),y+f*(1-f)*(2+.08*j),z-f*.74);
        axis.scale.set(r,r*1.6,r);
      }
      axis.updateMatrix();foam.setMatrixAt(i,axis.matrix);
    }
    foam.instanceMatrix.needsUpdate=true;
  };
}

// Canyon-facing ore tram. Local X follows the cliff, +Z faces the pad.
// All fixed pieces share a single batch. The cart resets inside the adits.
function canyonTram(live){
  const root=group(live,-42,17.5,78),fixed=group(root),cart=group(root);
  root.rotation.y=-1.94;
  const oak=0x9d5936,beam=0x653724,pine=0xcea06a,iron=0x293747,rust=0xa63f25;
  const rock=(x,y,z,w,h,d,color)=>{
    // Splayed sandstone foot, battered face and worn shelf. Use the
    // same bedding direction through both cuts, away from the rails.
    const P=[],I=[],n=10;
    for(const [level,r] of [[-1,.8],[-.82,.98],[-.32,.97],[-.22,.74],
      [-.14,.92],[.38,.87],[.83,.79],[.96,.61]]){
      for(let j=0;j<n;j++){
        const a=j*2*Math.PI/n,t=r*(.94+.06*Math.sin(j*4+x));
        // Sheared cut blocks with a clipped corner beside each lintel.
        const cut=q=>Math.sign(q)*Math.pow(Math.abs(q),.49);
        const X=w*t*cut(Math.cos(a)),Z=d*t*cut(Math.sin(a))*(j===2?.73:1);
        P.push(X,h*level+.047*X+.026*Z,Z);
        const i=P.length/3-1,k=i-j+(j+1)%n;
        if(i>=n)I.push(i-n,i,k-n,k-n,i,k);
      }
    }
    for(let j=1;j<n-1;j++)I.push(0,j,j+1,7*n,7*n+j+1,7*n+j);
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(P,3));
    g.setIndex(I);
    const planes=g.toNonIndexed();planes.computeVertexNormals();g.dispose();
    part(fixed,planes,color,x,y,z);
  };
  // Broad talus beneath the exposed outer end and a recessed back wall
  // behind the trestle. The high edge stays below the existing summit.
  rock(7,-11,-4,7.4,10,6.5,0xa35b36);
  rock(9,-9,-1,4,9,3.5,0xbd7344);
  rock(-7,-11,-3,4.2,10.5,4.6,0xa05b38);
  rock(2,-2,-6.8,10,11,5.4,0xb26943);
  rock(9,1,-5.6,5,7,4,0xa15031);
  rock(-4,-8,-4.6,5.2,5.1,3.5,0xac6141);
  for(const side of [-1,1]){
    const x=7*side;
    // Cut faces around each timber-lined opening.
    // Split the lintel into a lower corbel and offset upper fin.
    rock(x+side*1.7,3.82,-1.6,3.45,1.38,4.22,0xae603c);
    rock(x+side*2.18,5.84,-1.94,2.92,side>0?1.83:2.26,4.08,0xc57b4c);
    rock(x+side*3.83,4.42,.33,1.05,side>0?2.06:1.41,1.93,0x975438);
    rock(x+side*2,-4.2,-1.6,3.8,4,4.5,0x955033);
    rock(x+side*4.65,1,-1.5,1.67,5.2,4,0xc87b49);
    box(fixed,0x241a20,x+side*2.94,1.25,0,.18,3.1,3.5);
    box(fixed,0x362423,x+side*1.48,1.4,-1.45,3.1,2.8,.28);
    box(fixed,0x432c24,x+side*1.48,1.4,1.46,3.1,3,.32);
    for(let j=0;j<8;j++)
      box(fixed,j%3?beam:oak,x+side*1.5,.17+j*.348,1.64,3.05,.32,.08);
    for(const z of [-1.38,1.38]){
      box(fixed,beam,x+side*2.8,1.32,z,.33,3.3,.35);
      box(fixed,oak,x,2.18,z*.81,.4,1.04,.22).rotation.x=-Math.sign(z)*.72;
    }
    box(fixed,oak,x+side,2.75,1.68,2.4,.28,.22);
    box(fixed,oak,x+side*1.8,1.3,1.68,.27,3.2,.22);
    box(fixed,pine,x+side*.9,1.3,1.69,.21,3.18,.16).rotation.z=-side*.52;
    for(const z of [-1.4,1.4])box(fixed,pine,x,1.3,z,.36,3.2,.37);
    box(fixed,oak,x,2.83,0,.56,.5,3.75);
    box(fixed,iron,x,2.8,1.78,.6,.53,.18);
    box(fixed,0xffd569,x-side*.23,2.38,1.23,.32,.49,.32);
  }
  for(const z of [-.6,.6]){
    box(fixed,beam,0,-.62,z,20,.48,.45);
    box(fixed,iron,0,-.09,z,20,.18,.16);
  }
  for(let k=-13;k<=13;k++)box(fixed,k%2?oak:pine,k*.72,-.28,0,.44,.2,2);
  for(const x of [-6,-3,0,3,6]){
    box(fixed,beam,x,-.93,-2,.39,.38,6.6);
    box(fixed,oak,x,-3.1,-1.6,.34,.34,6.6).rotation.x=-.72;
    box(fixed,beam,x,-4.94,-4.07,.63,.78,.97);
    box(fixed,oak,x,-2.21,-.81,.31,2.47,.31);
    for(const z of [-.84,.84])box(fixed,iron,x,-.153,z,.4,.07,.27);
    box(fixed,iron,x,-.93,1.3,.44,.41,.13);
  }
  // Corrugated ore shed on the upper shelf, with a single pitched roof.
  box(fixed,beam,3,4,-2,5.9,.44,5);
  for(const x of [.55,5.45]){
    box(fixed,oak,x,1.8,-1.32,.32,4.3,.32);
    box(fixed,pine,x,2.6,-.94,.23,3.6,.24).rotation.x=.79;
  }
  for(let i=0;i<14;i++)box(fixed,[oak,0x93512f,0xb96e3d][i%3],.55+i*.38,5.8,-.38,.37,3.4,.15);
  box(fixed,beam,3,5.8,-2,5.4,3.4,3);
  for(let j=0;j<10;j++)
    box(fixed,[0xaa6944,0xaf704a,0x955632][j%3],3,4.31+j*.327,-.27,5.4,.35,.095).rotation.x=-.16;
  for(const x of [.4,3,5.6])box(fixed,beam,x,5.84,-.17,.16,3.45,.18);
  box(fixed,beam,3,7.42,-2.85,5.42,.4,1.39).rotation.x=.16;
  for(const x of [.42,5.58]){
    box(fixed,oak,x,7.34,-1.83,.22,.24,4.38).rotation.x=.16;
    box(fixed,pine,x,4.88,.02,.18,1.48,.15).rotation.z=x<3?-.79:.79;
  }
  for(let j=0;j<=18;j++)
    box(fixed,0x536061,.03+j*.33,7.73,-1.82,.065,.07,4.5).rotation.x=.16;
  box(fixed,oak,3,7.18,.34,6.21,.26,.18);
  box(fixed,iron,3,7.57,-1.82,6.2,.29,4.5).rotation.x=.16;
  for(const x of [2,4]){
    box(fixed,beam,x,5.96,-.23,1.38,1.44,.2);
    box(fixed,0xffcc68,x,5.96,-.1,1.12,1.13,.1);
    box(fixed,pine,x,5.26,.04,1.65,.14,.32);
    box(fixed,beam,x,5.96,0,1.24,.104,.09);
    box(fixed,beam,x,5.96,0,.12,1.2,.1);
  }
  box(fixed,rust,3,4.26,.31,5.8,.52,.42);
  const finish=new T.MeshStandardMaterial({vertexColors:true,roughness:.87,metalness:0});
  bake(fixed).material=finish;
  for(const z of [-.65,.65]){
    for(const x of [-.71,.71])rod(cart,iron,x,.33,z,.33,.22).rotation.x=Math.PI/2;
    box(cart,rust,0,1,z,2.2,.92,.12);
    for(const x of [-.92,.92])box(cart,iron,x,1,z*1.1,.12,.95,.08);
  }
  box(cart,beam,0,.96,0,2.12,.84,1.29);
  box(cart,iron,0,1.48,0,2.38,.16,1.59);
  for(let i=0;i<6;i++)part(cart,new T.OctahedronGeometry(.43),i%2?0xffb522:0xffdb63,(i%3-1)*.62,1.57,Math.floor(i/3)*.52-.26);
  bake(cart).material=finish;
  // Both pieces stay in tram-local coordinates. Keep the original animation
  // parent (including its current visibility and phase) through the swap.
  parkAsset('OreTram',asset=>{
    const works=asset.getObjectByName('MineWorks'),tub=asset.getObjectByName('OreTub');
    if(!works||!tub||works===tub)return;
    let valid=true;
    for(const node of [works,tub]){
      let count=0;
      node.traverse(m=>{
        if(!m.isMesh)return;
        count++;
        valid&&=!!(m.geometry.index&&m.geometry.attributes.uv&&m.material.isMeshStandardMaterial);
        m.castShadow=m.receiveShadow=true;
      });
      if(!count||!valid)return;
    }
    function install(){
      const old=[...fixed.children,...cart.children];
      fixed.add(works);cart.add(tub);
      live.dispatchEvent({type:'ore-ready'});
      for(const m of old){
        m.removeFromParent();
        if(m.isMesh&&m.material===finish)m.geometry.dispose();
      }
      finish.dispose();
    }
    if(live.userData.prepareAdit)void live.userData.prepareAdit(works,fixed,install);
    else install();
  },'8c7e5a347d80');
  return time=>{
    const x=(time*3.7)%24-9;
    cart.visible=Math.abs(x)<8.55;
    cart.position.x=x;
  };
}

// A single static paving print follows the existing cutouts, including the
// wave beach. Canvas coordinates are plaza units, +Z toward the ticket gate.
function plazaStone(geometry,waveRim,pavers){
  const canvas=document.createElement('canvas');
  canvas.width=1536;canvas.height=1152;
  const ctx=canvas.getContext('2d');
  ctx.setTransform(10,0,0,10,768,540);
  ctx.fillStyle='#efd09f';ctx.fillRect(-77,-54,154,116);
  // Carry the warmer Palm approach through the gate without a hard
  // colour boundary slicing across the staggered courses.
  const threshold=ctx.createRadialGradient(-53,1,4.2,-53,1,9);
  threshold.addColorStop(0,'#ecbd90');threshold.addColorStop(1,'#efd09f');
  ctx.fillStyle=threshold;ctx.fillRect(-62,-8,18,18);
  const disk=(x,z,r,col)=>{
    ctx.fillStyle=col;ctx.beginPath();ctx.arc(x,z,r,0,2*Math.PI);ctx.fill();
  };
  for(const [r,col] of [[12.96,'#faf0d5'],[12.1,'#f2d6ac'],[7.5,'#e2a574'],[7.15,'#fff1cf']])disk(0,8,r,col);
  // A little sun-baked colour variation on the outer north promenade.
  ctx.save();
  for(let j=-36;j<-11;j++)for(let i=-13;i<=15;i++){
    const x=i*1.8+(j&1)*.9,z=j*1.12;
    const f=Math.min(1,(j+36)/4,(-11-j)/6,(i+13)/4,(15-i)/5);
    if(Math.hypot(x,z-8)<18)continue;
    ctx.globalAlpha=f*.27;
    ctx.fillStyle=['#df905b','#f4bc85','#c67746','#ffe1ad','#e29e64'][Math.abs(31*i+7*j+i*j)%5];
    ctx.fillRect(x,z,1.8,1.12);
  }
  ctx.restore();
  // Keep the lighter limestone ring, sun-baked north tones and lane
  // artwork. The detail map supplies the joints on every exposed stone.
  ctx.save();
  ctx.beginPath();ctx.arc(0,8,12,0,Math.PI*2);
  ctx.moveTo(7.5,8);ctx.arc(0,8,7.5,0,Math.PI*2);
  ctx.fillStyle='#f3d4a9';ctx.fill('evenodd');
  ctx.globalCompositeOperation='destination-out';
  ctx.fillStyle='rgba(0,0,0,.5)';ctx.fillRect(-77,-54,154,116);
  ctx.restore();
  // Flush limestone edging follows the same cutout as the guest beach.
  // Only the plaza half of each stroke is visible outside the pool.
  const rim=new Path2D();
  waveRim.forEach(([x,z],i)=>i?rim.lineTo(x,z):rim.moveTo(x,z));
  rim.closePath();
  ctx.save();
  ctx.lineJoin='round';
  for(const [width,color] of [[1.94,'#b98058'],[1.74,'#ffeac1'],[1.46,'#f5d5a4'],[.26,'#fff0c9']]){
    ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke(rim);
  }
  ctx.setLineDash([.08,1.14]);ctx.lineWidth=1.71;
  ctx.strokeStyle='rgba(143,92,50,.55)';ctx.stroke(rim);
  ctx.restore();
  for(const [x,z,r] of [[0,8,8],[-14,-2,3.65],[-12.7,17.8,3.65],[7.5,21,3.65]]){
    const shade=ctx.createRadialGradient(x,z,r*.45,x,z,r);
    shade.addColorStop(0,'rgba(104,55,24,.34)');shade.addColorStop(1,'rgba(104,55,24,0)');
    disk(x,z,r,shade);
  }
  const {position,normal,uv}=geometry.attributes;
  for(let i=0;i<position.count;i++){
    if(normal.getZ(i)>.9)uv.setXY(i,(768+position.getX(i)*10)/1536,1-(540-position.getY(i)*10)/1152);
    else uv.setXY(i,.02,.02);
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return pavers.plaza(map);
}

// One glTF download, shared static geometry and PBR materials. Each optical
// lens has its own emission. The posts sit behind the two original hit centres.
function breakerBoxes(live,d,shade){
  function falloff(name,stops){
    const c=document.createElement('canvas');c.width=c.height=64;
    const ctx=c.getContext('2d'),p=ctx.createRadialGradient(32,32,0,32,32,32);
    for(const [r,v] of stops)p.addColorStop(r,'rgba(255,255,255,'+v+')');
    ctx.fillStyle=p;ctx.fillRect(0,0,64,64);
    const t=new T.CanvasTexture(c);t.name=name;return t;
  }
  const glow=falloff('Ruby scatter',[[0,.96],[.18,.78],[.37,.32],[.65,.08],[1,0]]);
  const ao=new T.MeshBasicMaterial({map:falloff('Baseplate contact',[[0,.63],[.44,.45],[.71,.13],[1,0]]),
    color:0x14212c,transparent:true,depthWrite:false});
  const plates=new T.PlaneGeometry(1.53,1.24);
  const fallbackRed=new T.MeshStandardMaterial({color:0x831024});
  function station(target,name,age){
    const {x,y,z,yaw}=target,u=Math.sin(yaw),v=Math.cos(yaw),X=x-d.origin-.36*u,Z=z-.36*v;
    const k=1.19,root=group(live,X,y,Z);root.scale.setScalar(k);root.rotation.y=yaw;root.name=name;
    // Flex above the weld, in each station's local facing direction.
    const pivot=group(root,0,.125,0),body=group(pivot,0,-pivot.position.y,0);
    pivot.name='Breaker spring';
    // Cheap silhouettes in the park's existing depth batch, never the fine screws.
    const post=1.06-breakerDrop,centre=1.59-breakerDrop;
    shade.box(X,y+post*.5*k,Z,.3*k,post*k,.30*k,'Breaker pedestals',yaw);
    shade.box(X,y+centre*k,Z,1.055*k,1.216*k,.49*k,'Breaker shells',yaw);
    shade.box(X+k*(-1.04*v+.41*u),y+centre*k,Z+k*(1.04*u+.41*v),.97*k,1.19*k,.072*k,'Breaker doors',yaw+.285);
    shade.round(X,y+(2.42-breakerDrop)*k,Z,.16*k,.17*k,.43*k,'Breaker beacons',10);
    const foot=new T.Mesh(plates,ao);foot.rotation.x=-Math.PI/2;foot.position.y=.012;root.add(foot);
    const halo=new T.Sprite(new T.SpriteMaterial({map:glow,color:0xff2412,transparent:true,
      depthTest:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));
    halo.name='Red scatter';halo.position.set(0,2.51-breakerDrop,0);halo.scale.setScalar(1.14);halo.visible=false;body.add(halo);
    // Accessible while the art is loading, including a functioning ready lamp.
    const gauge=breakerGauge(body);
    const spare=group(body,0,-breakerDrop,0);spare.name='Breaker fallback';
    const shoe=box(root,0x455b72,0,.064,0,.52,.128,.43);
    box(spare,0x455b72,0,breakerDrop+.27,0,.29,.31,.29);
    box(spare,0xffdfa5,0,1.59,0,1.08,1.25,.48);
    box(spare,0x22374c,0,1.59,.248,.88,1.06,.04);
    box(spare,0x238991,-1.04,1.59,.415,.98,1.20,.08).rotation.y=.285;
    box(spare,0xe4d8be,0,1.81,.3,.68,.3,.1);
    let button=rod(spare,0xec3022,0,1.326,.41,.175,.18);
    button.rotation.x=Math.PI/2;
    let beacon=rod(spare,fallbackRed.clone(),0,2.45,0,.168,.46);
    beacon.material.emissive.setHex(0xff2210);
    // Independent tint for the shadow under the lip when depressed.
    button.material=button.material.clone();
    let released=button.position.z;
    const paint=button.material.color.clone();
    function install(model){
      const lens=model.getObjectByName('Beacon'),cap=model.getObjectByName('Mushroom');
      if(!lens?.isMesh||!cap?.isMesh)return;
      lens.material=lens.material.clone();
      lens.material.emissiveIntensity=0;
      spare.removeFromParent();beacon.material.dispose();beacon.geometry.dispose();button.geometry.dispose();
      button.material.dispose();
      cap.material=cap.material.clone();paint.copy(cap.material.color);
      shoe.removeFromParent();
      root.add(model.getObjectByName('Breaker anchors'));
      body.add(model);beacon=lens;button=cap;released=cap.position.z;
    }
    let wasReady=false,since=0;
    function draw(t,eye){
      const on=target.on,ready=target.ready;
      if(ready&&!wasReady)since=t;
      wasReady=ready;
      // A 1.45 Hz rotating red flash with a distinct dark interval. There
      // is no trailing interpolation when a contact closes or a save loads.
      const phase=((t-since)*1.45)%1;
      const flash=ready?Math.max(0,Math.cos(phase*2*Math.PI))**.56:0;
      beacon.material.emissiveIntensity=flash*2.3;
      halo.visible=flash>.01;halo.material.opacity=flash*.84;
      // Only actual opening motion advances the display. A loaded or
      // reset circuit is already at its resting endpoint on the first draw.
      const elapsed=on?age():0;
      const ease=(a,b)=>T.MathUtils.smoothstep(elapsed,a,b);
      const stroke=.112*(ease(0,.068)-ease(.17,.305))-.009*(ease(.265,.32)-ease(.32,.41));
      // Damped recoil on the opening clock. Idle and restored switches
      // sit at exactly zero, including the inactive pump's infinite age.
      pivot.rotation.x=elapsed>0&&elapsed<.55
        ?-.24*Math.exp(-7*elapsed)*Math.sin(19*elapsed)*(1-ease(.40,.55)):0;
      // A dead button still clicks under the hand. The lamp, gauge and spring stay still.
      const tap=d.buttonPress?.fired&&!d.buttonPress.live&&d.buttonPress.target===target?.045*Math.sin(Math.PI*Math.min(1,d.buttonPress.since/.17)):0;
      button.position.z=released-stroke-tap;
      button.material.color.copy(paint).multiplyScalar(1-4.1*Math.max(0,stroke+tap));
      gauge(elapsed<.065?0:Math.min(4,1+Math.floor((elapsed-.065)/.18)));
      root.visible=(eye.x-d.origin-X)**2+(eye.y-y-1.4)**2+(eye.z-Z)**2<68**2;
    }
    return {install,draw};
  }
  const staff=station(d.staff.switch,'Service Nook breaker',()=>d.staff.travel*1.85);
  const pump=station(d.valves[0],'Palm River breaker',()=>d.palm.clear.active?d.palm.clear.age:Infinity);
  loadBreakerBox(model=>{
    fitBreaker(model);
    // Hardware is one indexed batch in the export. Split off the plate,
    // collar and bolts once, before both stations share the two geometries.
    const steel=model.getObjectByName('Hardware'),g=steel.geometry;
    const base=[],shaft=[],indices=g.index.array,y=g.attributes.position;
    for(let i=0;i<indices.length;i+=3){
      const a=indices[i],b=indices[i+1],c=indices[i+2];
      const fixed=Math.max(y.getY(a),y.getY(b),y.getY(c))<.14;
      (fixed?base:shaft).push(a,b,c);
    }
    const anchors=steel.clone();
    anchors.name='Breaker anchors';
    anchors.geometry=breakerSlice(g,base);
    g.setIndex(shaft);
    model.add(anchors);
    const other=model.clone(true);
    staff.install(model);pump.install(other);
  });
  return (t,eye)=>{staff.draw(t,eye);pump.draw(t,eye)};
}

async function finishBulrushes(mesh,slice){
  const west=mesh.name==='Planting_west';
  if(!west&&mesh.name!=='Planting_east')return;
  const g=mesh.geometry,{position:p,normal:n,color:c}=g.attributes,I=g.index.array;
  const [start,offset,leaves,heads,signature]=west?[23896,46071,330,79,1683010541]:[18073,38775,772,155,1110302569];
  // Only the freshly assembled Float32 layouts are eligible, before first upload.
  if([p,n,c].some(a=>a.itemSize!==3||a.count!==p.count||!(a.array instanceof Float32Array)||a.version!==0))return;
  if(p.count!==(west?32638:29507)||I.length!==(west?79188:80043)||
     mesh.material.name!=='Marsh planting'||g.groups.length)return;
  let hash=2166136261;
  for(let i=0;i<I.length;){
    if(slice.needed())await slice('reed signature');
    const end=Math.min(i+4096,I.length);
    for(;i<end;i++)hash=Math.imul(hash^I[i],16777619);
  }
  if((hash>>>0)!==signature)return;

  const V=()=>new T.Vector3(),A=V(),B=V(),C=V(),D=V(),axis=V(),side=V(),face=V(),tint=V();
  const pos=(v,i)=>v.fromBufferAttribute(p,i),put=(attr,i,v)=>v.toArray(attr.array,i*3);
  // A shallow cup across each ribbon. Follow the curve, keeping a little of the painted sky fill.
  function blade(i,near){
    const tip=i+(near?11:4),root=pos(A,i).lerp(pos(B,i+1),.5),end=pos(C,tip);
    if(!near){
      const drift=Math.sin(71*root.x+47*root.z);
      // Keep both feet and the tip. Roll the upper edge and ease the old angular elbow.
      const mid=pos(D,i+3).lerp(pos(B,i+2),.5);
      side.subVectors(B,mid).applyAxisAngle(axis.set(0,1,0),.22*drift);
      mid.addScaledVector(side,.22*drift);
      mid.x+=(end.x-root.x)*.055;mid.z+=(end.z-root.z)*.055;
      put(p,i+2,B.copy(mid).add(side));put(p,i+3,mid.sub(side));
    }
    const station=(l,r,u)=>{
      side.subVectors(pos(B,r),pos(D,l)).setY(0).normalize();
      axis.subVectors(end,root).setY(Math.max(.5,end.y-21.55));
      axis.x*=.25+1.5*u;axis.z*=.25+1.5*u;
      face.crossVectors(side,axis.normalize()).normalize();
      face.y+=.38;face.normalize();
      const edge=(j,s)=>put(n,j,B.copy(face).addScaledVector(side,s).normalize());
      edge(l,-.35);edge(r,.35);
      if(r===l+2){
        put(n,l+1,face);
        put(p,l+1,pos(B,l).lerp(pos(D,r),.5).lerp(pos(axis,l+1),.58));
      }
    };
    station(i,i+1,0);
    if(near){station(i+2,i+4,.28);station(i+5,i+7,.56);station(i+8,i+10,.82)}
    else station(i+3,i+2,.58);
    axis.subVectors(end,root).setY(Math.max(.5,end.y-21.55)*.45);
    face.crossVectors(side,axis).normalize();
    face.y+=.38;put(n,tip,face.normalize());
  }
  // Keep the shared rough, nonmetal Standard material. Soften the orange in linear light.
  const rust=(i,v,k)=>c.setXYZ(i,v.x*.79*k,v.y*.93*k,v.z*1.18*k);
  for(let t=0,pause=0;t<offset;t+=3){
    if(t>=pause){pause=t+384;if(slice.needed())await slice('bank reeds')}
    const i=I[t];
    if(I[t+1]!==i+1||I[t+2]!==i+2||I[t+3]!==i||I[t+4]!==i+2||I[t+5]!==i+3)continue;
    if(I[t+6]===i+3&&I[t+7]===i+2&&I[t+8]===i+4&&p.getY(i)<21.6&&
       pos(A,i).distanceTo(pos(B,i+1))>=.075){
      blade(i,false);t+=6;
    }else if(I[t+45]===i+8&&I[t+46]===i+9&&I[t+47]===i+5&&c.getX(i)>2*c.getY(i)){
      // Short, soft shoulders on distant spindles. Leave the authored axis and width intact.
      pos(A,i);pos(B,i+9);tint.fromBufferAttribute(c,i);
      rust(i,tint,.78);rust(i+9,tint,1.05);
      for(let j=1;j<=8;j++){
        const upper=j>4;
        p.setY(i+j,A.y+(B.y-A.y)*(upper?.935:.058));
        put(n,i+j,pos(D,i+j).sub(A).setY(0).normalize().setY(upper?.22:-.18).normalize());
        rust(i+j,tint,upper?1.02:.91);
      }
      t+=45;
    }
  }

  // Four nearby leaves lend two vertices and four triangles apiece to a seed head.
  // Compact forwards in the existing buffers. Keep every arch station and the broad central fold.
  let v=start,t=offset;
  const keep=[0,1,2,4,5,6,7,8,10,11],buffers=[p,n,c];
  const strip=[0,1,3,0,3,2,2,3,5,2,5,4,3,6,5,4,5,7,5,8,7,5,6,8,7,8,9];
  for(let k=0,i=start;k<leaves;k++,i+=12){
    if(k%32===0&&slice.needed())await slice('island blades');
    blade(i,true);
    if(k<leaves-4*heads){v+=12;t+=39;continue}
    for(const j of strip)I[t++]=v+j;
    for(const j of keep){
      for(const a of buffers)a.copyAt(v,a,i+j);
      v++;
    }
  }
  // Rounded caps with a narrow basal collar and a softer crown. Blend normals around both lips.
  const ring=(count,height,radius,slope,light)=>{
    for(let j=0;j<count;j++){
      const a=j*2*Math.PI/count;
      D.copy(side).multiplyScalar(Math.cos(a)).addScaledVector(face,Math.sin(a));
      put(p,v,C.copy(A).lerp(B,height).addScaledVector(D,radius));
      put(n,v,D.addScaledVector(axis,slope).normalize());
      rust(v++,tint,light);
    }
  };
  for(let k=0,i=start+12*leaves;k<heads;k++,i+=14){
    if(k%16===0&&slice.needed())await slice('island heads');
    pos(A,i);pos(B,i+13);axis.subVectors(B,A).normalize();
    side.subVectors(pos(C,i+1),pos(D,i+4));
    const radius=side.length()*.5;
    face.crossVectors(side.normalize(),axis).normalize();
    tint.fromBufferAttribute(c,i).lerp(C.fromBufferAttribute(c,i+13),.5);
    const b=v;
    put(p,v,A);put(n,v,D.copy(axis).negate());rust(v++,tint,.79);
    ring(4,.032,.71*radius,-1.02,.84);
    ring(6,.112,radius,-.11,.94);
    ring(6,.884,.97*radius,.13,1.06);
    ring(4,.96,.67*radius,1.05,1.09);
    put(p,v,B);put(n,v,axis);rust(v++,tint,1.08);
    for(let j=0;j<4;j++){
      const next=(j+1)%4;
      I[t++]=b;I[t++]=b+1+j;I[t++]=b+1+next;
      I[t++]=b+21;I[t++]=b+17+next;I[t++]=b+17+j;
    }
    for(const [lo,m,hi,h] of [[1,4,5,6],[5,6,11,6],[11,6,17,4]]){
      for(let a=0,d=0;a<m||d<h;){
        I[t++]=b+lo+a%m;I[t++]=b+hi+d%h;
        I[t++]=(a+1)*h<=(d+1)*m?b+lo+(++a)%m:b+hi+(++d)%h;
      }
    }
  }
  // Last in-place edit, still off scene. Fit the final Float32 vertices once.
  if(!p.normalized&&!p.isInterleavedBufferAttribute&&!g.morphAttributes.position&&p.array.length===3*p.count)
    await pondBounds(g,p,slice.needed,name=>slice('reed '+name));
  else{g.computeBoundingBox();g.computeBoundingSphere()}
}

// ReedwaterPassage · two pairs of yellow chevrons on the swim gates.
// Each pair owns a contiguous block of vertices and complete triangles.
async function removePondChevrons(g,slice){
  if(g?.index?.count!==17544||g.attributes.position.count!==7932||g.groups.length)return;
  const attrs=Object.values(g.attributes);
  if(attrs.some(a=>a.isInterleavedBufferAttribute||a.count!==7932)||!g.attributes.color)return;
  // Fail closed on re-export, even if the counts happen to match.
  let hash=2166136261;
  for(const {array:a} of [g.index,g.attributes.position,g.attributes.color]){
    const bytes=new Uint8Array(a.buffer,a.byteOffset,a.byteLength);
    for(let i=0;i<bytes.length;){
      if(slice.needed())await slice('gate signature');
      const end=Math.min(i+8192,bytes.length);
      for(;i<end;i++)hash=Math.imul(hash^bytes[i],16777619);
    }
  }
  if((hash>>>0)!==3113472921)return;
  if(slice.needed())await slice('gate signature');
  const ids=g.index.array,kept=new Uint16Array(15432);
  kept.set(ids.subarray(0,1824));
  for(let i=2880;i<9012;i++)kept[i-1056]=ids[i]-966;
  if(slice.needed())await slice('gate indices');
  for(let i=10068;i<ids.length;i++)kept[i-2112]=ids[i]-2014;
  if(slice.needed())await slice('gate indices');
  for(const [name,{array:a,itemSize:n,normalized}] of Object.entries(g.attributes)){
    const data=new a.constructor(5918*n);
    data.set(a.subarray(0,744*n));
    data.set(a.subarray(1710*n,4204*n),744*n);
    data.set(a.subarray(5252*n),3238*n);
    g.setAttribute(name,new T.BufferAttribute(data,n,normalized));
  }
  g.setIndex(new T.BufferAttribute(kept,1));
}

// Battery Pond north wall. +Z faces the shaft. The roller hood, tracks and
// cantilevered sill share one fixed draw, separate from the curtain and lamp.
function pondHatchFrame(hatch,finishAsset){
  const seam=0x101d29,iron=0x233c50,steel=0x708d9c,edge=0xb9ced0,
    enamel=0x087c86,fold=0x125969,cream=0xf3ddb2,amber=0xffc21a;
  // Match the authored face palette with normalized metalness/roughness bytes.
  const finishes={
    [seam]:[0,230], [iron]:[209,145], [steel]:[237,94], [edge]:[247,61],
    [enamel]:[0,82], [fold]:[0,112], [cream]:[0,87], [amber]:[0,102]
  };
  const position=[],color=[],index=[],mr=[],tint=new T.Color();
  function face(points,paint){
    const base=position.length/3;
    tint.setHex(paint);
    const [metalness,roughness]=finishes[paint];
    for(const p of points){
      position.push(...p);color.push(tint.r,tint.g,tint.b);
      mr.push(metalness,roughness);
    }
    for(let i=2;i<points.length;i++)index.push(base,base+i-1,base+i);
  }
  // Extrude a convex section. Separate face vertices keep the press folds
  // crisp. An edge can carry a different finish along the entire run.
  function run(axis,start,end,section,paint){
    const at=w=>section.map(([u,v])=>axis==='x'?[w,u,v]:axis==='y'?[v,w,u]:[u,v,w]);
    const a=at(start),b=at(end);
    for(let i=0;i<a.length;i++){
      const j=(i+1)%a.length;
      face([a[i],a[j],b[j],b[i]],section[i][2]??paint);
    }
    face(a.reverse(),paint);face(b,paint);
  }
  const panel=(c,x,y,w,h,z0,z1,r)=>{
    const l=x-w/2,b=y-h/2,t=y+h/2,q=x+w/2;
    run('z',z0,z1,[[l+r,b],[q-r,b],[q,b+r],[q,t-r],[q-r,t],[l+r,t],[l,t-r],[l,b+r]],c);
  };
  const boss=(c,x,y,r,z0,z1,n=12)=>run('z',z0,z1,Array.from({length:n},(_,i)=>{
    const a=i*2*Math.PI/n;return [x+r*Math.cos(a),y+r*Math.sin(a)];
  }),c);

  // Bed the casting into the ledges. The dark throat ends at the original
  // mouth plane, behind the seven moving slats (z = 5 to 19 cm).
  panel(iron,0,.38,4.1,3.61,-1.52,-.12,.27);
  panel(seam,0,.43,3.3,2.66,-.17,0,.09);
  // Rolled enamel cover with cream waist and a turned-under lower lip.
  // Stay behind the curtain's front plane across the flight opening.
  run('x',-1.93,1.93,[[1.68,-.23],[2.225,-.23],[2.225,.002],[2.19,.095],
    [2.11,.16],[2.035,.188,cream],[1.93,.188],[1.81,.157,fold],
    [1.73,.102,edge],[1.68,.035,seam]],enamel);
  // A two-step socket seats the original status dome above the drum.
  run('x',-.35,.35,[[2.15,-.36],[2.29,-.3],[2.29,.15],[2.22,.19],[2.15,.15]],iron);
  run('y',2.27,2.39,[[-.25,-.16],[-.15,-.26],[.14,-.26],[.23,-.16],
    [.23,.16],[.14,.26],[-.15,.26],[-.25,.16]],steel);

  // A folded launch tray. Preserve the old leading edge and hazard rhythm.
  run('x',-1.815,1.815,[[-.865,-.52],[-.615,-.52],[-.615,.96,edge],
    [-.67,1.045,iron],[-.82,1.045,iron],[-.865,.96,iron]],steel);
  for(let i=0;i<6;i++)panel(amber,-1.595+i*.58,-.745,.29,.16,1.025,1.08,.023);
  for(const s of [-1,1]){
    const x=s*1.665;
    // Shallow channels and rub strips: the second guard exits almost
    // parallel to the wall, across the right post.
    panel(fold,x,.48,.26,2.45,-.18,.16,.06);
    panel(steel,x,.48,.24,2.4,.14,.245,.055);
    panel(iron,x,.5,.195,2.05,.23,.28,.055);
    panel(amber,x,.5,.12,1.85,.27,.31,.045);
    for(const y of [-.49,1.49])boss(edge,x,y,.04,.27,.32,6);
    // Flanged bearing at each end of the roller shaft.
    boss(iron,x,1.923,.238,.05,.23);
    boss(edge,x,1.923,.174,.21,.265);
    boss(fold,x,1.923,.128,.25,.293);
    boss(steel,x,1.923,.073,.28,.325,6);
    // Keep the knees inboard of the western shoal under the tray corner.
    const foot=s*1.6;
    run('y',-3,-1.32,[[-.86,foot-.17],[-.51,foot-.17],[-.44,foot-.1],
      [-.44,foot+.1],[-.51,foot+.17],[-.86,foot+.17]],iron);
    const knee=s*.92;
    run('x',knee-.08,knee+.08,[[-1.36,-.16],[-.84,-.16],[-.84,.68],[-.96,.68,steel]],fold);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(position,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(color,3));
  geo.setIndex(index);geo.computeVertexNormals();
  geo.setAttribute('parkMR',new T.BufferAttribute(new Uint8Array(mr),2,true));
  const surface=new T.MeshStandardMaterial({vertexColors:true});
  surface.onBeforeCompile=finishShader;
  surface.customProgramCacheKey=()=>'park-mr-1';
  surface.envMap=finishAsset?.existingProbe?.()??null;
  surface.envMapIntensity=.65;
  const frame=part(hatch,geo,surface);
  frame.name='Battery Pond · patrol hatch';
}

function* buildGreyboxView(scene,d,player,waterSurface,finishAsset,warmGhost){
  // v0.426 perf bench (opt-in ?perf&bench only): presentation groups are tagged for draw-only hides, and a few
  // per-frame presentation updates can be skipped while globalThis.__benchOff is set. Without the bench both are inert.
  yield;const benchTag=(o,k)=>{if(o)o.userData.bench=k;return o};
  yield;const O=d.origin,g=group(scene,O,0,0),live=group(scene,O,0,0);
  // Only an installed baked rig opts in. Overlap first-visit art with the
  // async world build; parkAsset still gates installation and tracks errors.
  const baked=scene.children.some(o=>o.isDirectionalLight&&o.userData.parkSun);
  const warmArt=baked&&!!globalThis.__parkBuildGate;
  // Only these installed solids opt in. Preserve their real hierarchy,
  // depth sides and the normal moving sun pass even with a full atlas.
  function enableSunCaster(mesh,triangles,fixed=true){
    const g=mesh?.geometry,m=mesh?.material;
    if(!baked||mesh?.constructor!==T.Mesh||!m||Array.isArray(m)||m.transparent||m.opacity!==1||
       m.alphaTest||m.alphaHash||m.alphaMap||m.displacementMap||m.wireframe||m.transmission||
       !g?.attributes.position||g.morphAttributes.position||mesh.customDepthMaterial||
       (g.index?.count??g.attributes.position.count)!==3*triangles)return;
    mesh.castShadow=true;
    if(fixed)mesh.userData.fixedSun=true;
  }
  yield;let installYardArt;
  const yardArt=d.tutorial?tutorialYardArt(O,asset=>installYardArt(asset)):null;
  if(d.parkSave?.stop==='entry')yardArt?.prepare();
  // Both static picnic installations use exactly the same authored kit.
  // Decode once, keep the source pristine, and clone each placement's
  // material identities independently. The two installers never mutate
  // shared source geometry; the pavilion creates its own merged geometry.
  yield;let picnicSource=null,picnicRequested=false;
  yield;const picnicWaiters=[];
  function loadCourtPicnic(install){
    if(picnicSource){schedulePicnic(install);return}
    picnicWaiters.push(install);
    if(picnicRequested)return;
    picnicRequested=true;
    parkAsset('CourtPicnic',model=>{
      picnicSource=model;
      for(const apply of picnicWaiters.splice(0))schedulePicnic(apply);
    },'0.1236.0-dev');
  }
  function schedulePicnic(install){
    const trace=globalThis.__assetTrace;
    if(trace)trace.pending++;
    setTimeout(()=>{
      const start=performance.now();
      try{
        const copy=picnicSource.clone(true),materials=new Map();
        copy.traverse(o=>{if(o.isMesh){
          const independent=m=>{if(!materials.has(m))materials.set(m,m.clone());return materials.get(m)};
          o.material=Array.isArray(o.material)?o.material.map(independent):independent(o.material);
        }});
        install(copy);
      }catch(error){if(trace)trace.failures.push({name:'CourtPicnic placement',error:String(error).slice(0,120)});console.warn('Keeping picnic fallback',error)}
      finally{if(trace){const end=performance.now();trace.events.push({name:'CourtPicnic placement',phase:'install',start,end,ms:end-start});if(trace.events.length>600)trace.events.shift();trace.pending--}}
    },0);
  }

  yield;const nursery=plantedBanks(live);
  yield;const wheelCore=group(live),bankPanel=group(live);
  yield;const gapFinish=gapStone(d),shade=sceneryShadows(live);
  yield;const summitFurniture=group(live);
  const southRails=[];
  let roofDefeat=false;
  yield;summitFurniture.name='Summit · original boarding furniture fallback';
  yield;const exactSummitRail=(r,S,O)=>{
    const x=Math.round((r.x-O)*100)/100,z=r.z,y=r.h;
    return Math.abs(y-(S.land.h+1.08))<.001&&
      (x===-17.27&&z===-95||x===-20.94&&z===-95||x===-19.1&&(z===-90.46||z===-99.54))||
      Math.abs(y-(S.deck.h+1.08))<.001&&
      (x===-34.25&&(z===-96.46||z===-104.94)||x===-30.56&&z===-102.3||x===-37.94&&z===-97.97);
  };

  yield;const pavers=parkPaving(),palmStone=pavers.batch('Palm River paving'),
    highStone=pavers.batch('Market paving'),entryStone=pavers.batch('Ticket paving');
  // Beam endpoints registered to the owner’s marked plan using the plaza pavers.
  // Keep the old right shoulder and its backing out of the permanent scenery bake.
  yield;let dressPalmPots;
  yield;const palmFallback=group(live),palmPiers=group(live),shopLiner=group(live);
  yield;shopLiner.name='Swim Supplies exterior side and trim fallback';
  // Extend toward the fence (+local Z), keeping the rock-side post fixed.
  yield;const palmYaw=-.225,extension=.78;
  yield;const palmBeam={x:-49.31+Math.sin(palmYaw)*extension/2,
    z:-.10+Math.cos(palmYaw)*extension/2,length:8.61+extension};
  yield;const white=0xfff5dc,blue=0x136480,navy=0x1d2b4f,amber=0xffac18,mint=0x2fd49c,tomato=0xf16d45,BANKH=d.bank.h,steel2=0x9aa4b0;
  yield;const palette={canopyFloor:0xc9b98d,canopyTower:0x8c6f4e,canopyDeck:0xb48a5a,canopyBridge:0xa57b4c,canopyRock:0x8f927a,canopyHedge:0x4f8f45,canopyPlank:0xb48a5a,canopyBasinFloor:0x4f7480,canopyWall:0xcfc6b0,canopyRim:0x7f9a62,pumpWall:0x587287,pumpDeck:0x587d89,pumpWalk:0x25778f,entry:0xf1ba76,hub:0xffdfa6,fountain:0x19bcbf,gap:gapFinish.marker,bank:0xa8c979,wall:0xc79064,
    mouth:0xffdfa6,shutter:navy,parapet:0xe8c38f,channel:0x9c7b5c,
    path:0xf3d29a,palm:0xe7c98e,hill:0x8fa86a,slidepad:0x3fa9f5,works:0xd9d2c3,runoutFloor:0x2f8fb0,
    landing:0xe6dcc6,trail:0xe9cf96,meadow:0x9cc07a,terrace:0xd8c08c,rock:0x8a9a6a,ledge:0xf0d6a0,chuteBed:0x3d6f7c,grate:0x56606e,reeds:0x5f8f3e,poolFloor:0x3b6a55,bermWall:0x8fb86a};
  yield;const round=['swimSupplies','arcade','hub','berm','runoutFloor','waveFloor','fountain','stone','cablePillar'];
  // Shared hydro batching stays available to the river-side fixtures.
  function hydroBoxBatch(parent,parts,name){
    if(!parts.length)return;
    const batch=new T.InstancedMesh(parts[0].geometry,parts[0].material,parts.length);
    batch.name=name;batch.castShadow=batch.receiveShadow=true;
    parts.forEach((m,i)=>{m.updateMatrix();batch.setMatrixAt(i,m.matrix)});
    batch.instanceMatrix.needsUpdate=true;batch.computeBoundingSphere();parent.add(batch);
    for(const m of parts)parent.remove(m);
  }
  // v0.96 wall cutback: plan polygon (given corners, then the cut face back to the wall's south end), extruded and capped.
  yield;let westCore;
  yield;const cutWall=(col,corners,y0,y1,steps=1)=>{const C=d.eastWall.cut,face=C.pts.slice().reverse().map(([x,z])=>[x,Math.min(z,-22)]),pts=[...corners,...face];
    const sh=new T.Shape();pts.forEach(([x,z],k)=>k?sh.lineTo(x,-z):sh.moveTo(x,-z));sh.closePath();
    const m=part(g,new T.ExtrudeGeometry(sh,{depth:y1-y0,steps,bevelEnabled:false,curveSegments:1}),col,0,y0,0);m.rotation.x=-Math.PI/2;return m};
  // Static shell only. Original source footprints are used for the
  // fallback so a failed export/load cannot create a missing wall.
  // The first Filter Works doorway is one visual floor joint. Its original
  // collision remains split between the hub and court and stays exactly put.
  yield;const courtMouth=d.corridor.court,worksEntryDoor=d.shutters[0];
  yield;const courtFit=worksEntryDoor.x-O===47&&worksEntryDoor.z===25&&courtMouth.d===10&&
      courtMouth.h===d.heights.plaza&&courtMouth.x-O-courtMouth.w/2===42
    ? {x:worksEntryDoor.x-O+.32,z0:worksEntryDoor.z-5,z1:worksEntryDoor.z+5} : null;
  yield;const ticketRock=group(live);
  yield;const thresholdFallback=group(live),thresholdWalls=[];
  yield;thresholdFallback.name='Pump Hall · original threshold fallback';
  yield;const returnFallback=group(live);
  yield;const galleryOccluders=[],westGallery=[],arenaSolid=[];let galleryDeck=null,galleryExtension=null,pressureNorth=null,updateChannels;
  yield;const intakePartition=group(live);
  // A through-bored bulkhead shares the divider's existing ride cutaway.
  yield;{
    yield;const x=d.works.site.dx+164,z=d.works.site.dz-2.5,y=22.9;
    yield;const frame=new T.Shape();
    yield;frame.moveTo(-2.5,-2.5);yield;frame.lineTo(-2.5,2.5);yield;frame.lineTo(2.5,2.5);yield;frame.lineTo(2.5,-2.5);yield;frame.closePath();
    yield;const bore=new T.Path();yield;bore.absarc(0,0,1.43,0,Math.PI*2,false);yield;frame.holes.push(bore);
    yield;const plate=new T.ExtrudeGeometry(frame,{depth:2.14,bevelEnabled:false,curveSegments:24});
    yield;part(intakePartition,plate,0x203b52,x-1.07,y,z).rotation.y=Math.PI/2;
    yield;for(const side of [-1,1]){
      yield;const face=x+side*1.07;
      yield;const flange=new T.RingGeometry(1.4,2.1,48);
      yield;part(intakePartition,flange,0x207f90,face+side*.03,y,z).rotation.y=side*Math.PI/2;
      yield;for(const [r,t,c] of [[2.07,.076,0x90aabb],[1.43,.14,0x10283e],[1.68,.047,0xffba25]])
        ring(intakePartition,c,face+side*.065,y,z,r,t).rotation.y=Math.PI/2;
      yield;for(let i=0;i<12;i++){
        yield;const a=i*Math.PI/6;
        yield;rod(intakePartition,0xaac1cf,face+side*.083,y+1.87*Math.cos(a),z+1.87*Math.sin(a),.105,.14).rotation.z=Math.PI/2;
      }
    }
    yield;pressureWallSkin(live,intakePartition,d.works.site);
    yield;const intakeBake=bake(intakePartition);
    yield;if(intakeBake?.geometry.attributes.position.count===30516){intakeBake.userData.exactTightFixture='Filter Works intake partition';tightStaticFrustum(intakeBake);indexStaticStone(intakeBake);}
  }
  yield;const transferSlab=group(g); // Same permanent geometry and collision, independent colour submission in the chase cutaway.
  yield;const lawnBeds=[];
  yield;yield* (function*(){for(const b of d.platforms){
    yield;if(b.kind==='litterBin'||b.pondPart||b.kind==='splash')continue; // authored splash kit, invisible collision proxies
    yield;if(b.gallery)continue;
    yield;if(b===d.works.perimeter.partition||b===d.works.perimeter.lintel){
      yield;box(intakePartition,palette.pumpWall,b.x-O,b.h-b.thickness/2,b.z,b.w,b.thickness,b.d);
      yield;continue;
    }
    yield;if(b.kind==='worksReturn'){
      yield;box(returnFallback,b.h===21.24?0xffbc20:0x344f66,b.x-O,b.h-b.thickness/2,b.z,b.w,b.thickness,b.d);
      yield;continue;
    }
    yield;if(b.kind==='pumpWall'&&b.d===6&&
       (b.x-O===73&&b.w===12&&b.z===35&&b.h===19.5||
        b.x-O===72&&b.w===14&&b.z===51&&b.h===25)){
      yield;thresholdWalls.push(b);
      yield;box(thresholdFallback,palette.pumpWall,b.x-O,b.h-b.thickness/2,b.z,b.w,b.thickness,b.d);
      yield;continue;
    }
    yield;if(b.palmEntryLeaf||b.palmEntryPost||b.palmSouthReturn||b.courtFixture||b.nookCourse||b.arenaPart||b.outletRock||b===d.palm.queue.belt.housing||b===d.palm.court.floor)continue;
    yield;if(b===d.hillside.rockEast){
      yield;const face=new T.Shape();
      yield;face.moveTo(18,-8);yield;face.lineTo(7,-8);
      yield;for(const [y,r] of d.hillside.nookRelief)face.lineTo(7+r,y);
      yield;face.lineTo(18,20);yield;face.closePath();
      yield;const core=part(g,new T.ExtrudeGeometry(face,{depth:5,bevelEnabled:false}),0xb46e46,-88,0,0);
      yield;core.rotation.y=Math.PI/2;
      yield;continue;
    }
    yield;if(b===d.hillside.lawn){
      yield;const shape=new T.Shape(b.outline.map(([x,z])=>new T.Vector2(x,-z)));
      // The bed stops just short of the top. The turf (palm-lawn.js) caps it at the same height.
      yield;const turf=new T.ExtrudeGeometry(shape,{depth:b.thickness-.07,bevelEnabled:false});
      yield;part(g,turf,palette.meadow,0,b.h-b.thickness,0).rotation.x=-Math.PI/2;
      yield;continue;
    }
    // v0.78: skip only the Canopy terrace object (custom mesh below); Palm River's rectangular
    // 'terrace' platforms (upper dock, slide-top deck, overlook) use this generic loop again.
    // The tube already has a swept mesh. Its broad-phase rectangle is never scenery.
    yield;if(b.kind?.startsWith("tutorial")||b.orangeShell||b===d.canopy?.terrace)continue;
    yield;if(b===d.palm.pad||b===d.orange.pad||b.kind==='canyon'||b.kind==='riverStone'||b.hydro)continue;  // v0.97 Sun Wheel intake pieces: drawn with the installation
    yield;if(b===d.bank&&d.canopy?.hydro){  // Keep the turbine pit and the wide loading well open.
      yield;const P=d.canopy.hydro.pit,x0=b.x-O-b.w/2,x1=b.x-O+b.w/2,z0=b.z-b.d/2,z1=b.z+b.d/2,y0=b.h-b.thickness,c=0xc3895f;
      yield;const cut=z1-BANK_CUT; // the fitted ledges (gap-banks.js) fill the front
      yield;const slab=(ax,bx,az,bz,top)=>box(g,c,(ax+bx)/2,(y0+top)/2,(az+bz)/2,bx-ax,top-y0,bz-az);
      // Remove only the bank's south plane behind the two carved spans.
      // Keep its original panel until the validated bank export is ready.
      yield;const main=slab(x0,P.x0,z0,cut,b.h),geo=main.geometry.clone();
      yield;const n=geo.attributes.normal,ix=[];
      yield;for(const i of geo.index.array)if(n.getZ(i)<.99&&(!d.canopy.hydro.wheel.bay||n.getY(i)<.99))ix.push(i);
      yield;geo.setIndex(ix);yield;geo.clearGroups();yield;main.geometry=geo;
      // One continuous perimeter. Rebuild just the cap around the well.
      if(d.canopy.hydro.wheel.bay)aroundBay(d.canopy.hydro.wheel.bay,x0,P.x0,z0,cut,(a,b,c,e)=>{
        const m=part(g,new T.PlaneGeometry(b-a,e-c),main.material,(a+b)/2,BANKH,(c+e)/2);
        m.rotation.x=-Math.PI/2;
      });
      yield;const face=(parent,a,b,lo,hi)=>part(parent,new T.PlaneGeometry(b-a,hi-lo),c,(a+b)/2,(hi+lo)/2,z1);
      yield;face(g,x0,-16.5,y0,b.h);yield;g.children.at(-1).position.z=cut;
      yield;slab(P.x0,x1,z0,P.z0,b.h);yield;slab(P.x0,x1,P.z1,cut,b.h);yield;slab(P.x0,x1,P.z0,P.z1,P.floor);
      yield;continue;
    }
    // The seabed is drawn in gap-banks.js. The flat floor stays just below it as a backstop.
    yield;if(b.kind==='gap'){yield;box(g,palette.gap,b.x-O,b.h-.35-b.thickness/2,b.z,b.w,b.thickness,b.d);yield;continue}
    yield;if(b.kind==='wall'&&b.x===O&&b.z===-122&&b.h===32&&b.w===78&&b.d===6){
      yield;rockPart(box(wheelCore,palette.wall,0,12,-122,78,40,6),ROCK.high,'Old north/west Gap wall core');
      yield;continue;
    }
    yield;if(b===d.canopy.hydro.wheel.ridge){
      // Keep the solid ridge, its top and the hidden sides. The two exposed
      // planes above the paving belong to the fitted ledges (wheel-west-rock.js).
      yield;const core=box(g,0xa06345,b.x-O,b.h-b.thickness/2,b.z,b.w,b.thickness,b.d);
      yield;const geo=core.geometry.clone(),ix=[],n=geo.attributes.normal;
      yield;for(const k of geo.index.array)if(n.getX(k)<.99&&n.getZ(k)<.99)ix.push(k);
      yield;geo.setIndex(ix);yield;geo.clearGroups();yield;core.geometry=geo;
      yield;const face=(root,lo,hi)=>{
        const m=part(root,new T.PlaneGeometry(b.d,hi-lo),core.material,b.x-O+b.w/2,(hi+lo)/2,b.z);
        m.rotation.y=Math.PI/2;
        part(root,new T.PlaneGeometry(b.w,hi-lo),core.material,b.x-O,(hi+lo)/2,b.z+b.d/2);
      };
      yield;face(g,b.h-b.thickness,9.44);
      yield;continue;
    }
    yield;if(b.cut&&b!==d.eastWall){yield;cutWall(palette.wall??white,[[33,b.z+b.d/2],[33,b.z-b.d/2],[39,b.z-b.d/2]],b.h-b.thickness,b.h);yield;continue}
    yield;if(b===d.eastWall){ // v0.91.2: draw the wall in two pieces so the shortcut slot (z -44 +-1.5, collision already cut) is a real opening
      yield;const col=palette.wall??white,z0=b.z-b.d/2,z1=b.z+b.d/2,top=b.h,bot=b.h-b.thickness;
      yield;const C=b.cut;  // v0.96: the stretch beside the stairs follows Joel's curved cutback (capped extrusion)
      // Back the new shallow masonry joints, leaving the turbine and plaza bounds intact.
      yield;const limit=d.canopy.hydro.house.z1;
      yield;for(const [a,e,inset] of [[z0,limit,0],[limit,-61,.73],[-61,-45.5,0],[-42.5,C?C.z1:z1,0]])
        rockPart(box(a===z0?wheelCore:g,col,b.x-O+inset/2,(top+bot)/2,(a+e)/2,b.w-inset,top-bot,e-a),ROCK.natural,'East cutback old retaining wall');
      yield;if(C)westCore=cutWall(col,[[33,z1],[33,C.z1]],bot,top,4);
      yield;if(top>26.1)box(g,col,b.x-O,(top+26.1)/2,-44,b.w,top-26.1,3);
      yield;continue;
    }
    yield;if(b.wardenPart||['servicePaving','serviceFrame','coolantRail','market','recessWall','terraceWall','hubLift','hubBridge','bridgeRail','canopyFloat','returnGate','canopyIsland','canopyBasinFloor','canopyRim','canopyHedge','canopyRock','canopyRack','canopyGrate','canopyLog','culvertHeadwall','canopyFloor','canopyPlank','canopyStairs','piston','press','intake','pressBase','pipeRun','crank','ram','motor','feedTube','cooler','tank','terminal','serviceGlass','pumpGate','pumpGlass','gondola','flume','gate','shutter','lift','ceiling','raft','isle','housing','railing','fence','wireFence','stairGate','staffGate','stairs','guestSteps','rocker','controlDesk',...round].includes(b.kind)||b.topAt)continue;
    // Recessed core of the Filter Works press runway. pressCasing fits its plates.
    yield;if(b===d.works?.runway){
      yield;box(g,0x153650,b.x-O,(b.h+8)/2-.1,b.z,b.w-.6,b.h-8.3,b.d-.6);
      yield;continue;
    }
    // Keep the dive bed independent of the raised roller rack.
    yield;if(b===d.hillside.chuteBed){
      yield;box(g,0x244658,b.x-O,b.h-(b.thickness+.55)/2,b.z,b.w,b.thickness-.55,b.d);
      yield;continue;
    }
    yield;if(b===d.hillside.grove||b===d.hillside.stairCheek||d.hillside.guestReturns.includes(b)){
      // Retain the lawn on top only. The exposed foundation is stone
      // even below the lower ledges, as seen from the approach.
      yield;const h=b.thickness-.14,cut=b===d.hillside.stairCheek?INSET:0;
      yield;rockPart(box(g,0xa86846,b.x-O-cut/2,b.h-.14-h/2,b.z,b.w-cut,h,b.d),ROCK.natural,'Palm lawn retaining core');
      // The turf's lip steps back where the staff gate ledges pass in front of it.
      yield;if(b===d.hillside.guestReturns[0]){
        const west=b.x-b.w/2,east=b.x+b.w/2,north=b.z-b.d/2,at=O-111.6,south=-6.4;
        lawnBeds.push({...b,x:(west+at)/2,w:at-west},{...b,x:(at+east)/2,w:east-at,z:(north+south)/2,d:south-north});
      }else lawnBeds.push(b);
      yield;continue;
    }
    // The grove runs on north of the tower, and across the raft landing, at
    // the same height. Share its cap.
    yield;if(b===d.hillside.meadow||b.kind==='meadow'&&b.x-O===-137&&b.z===-16){
      // Behind the staff stair's ledges the bank stops short of its edge.
      yield;const cut=b===d.hillside.meadow?INSET:0;
      yield;box(g,palette.meadow,b.x-O-cut/2,b.h-.07-b.thickness/2,b.z,b.w-cut,b.thickness-.14,b.d);
      yield;lawnBeds.push(b);
      yield;continue;
    }
    yield;if(b===d.hillside.rock||b===d.hillside.rockWest||b===d.hillside.nookBack){
      // Core behind the industrial panels (raft-panels.js). Only the faces towards the crossing step back.
      yield;const north=b===d.hillside.nookBack?INSET:0;
      yield;const core=box(g,0xb07a54,b.x-O+INSET/2,b.h-b.thickness/2,b.z+north/2,b.w-INSET,b.thickness,b.d-north);
      // A plain buffer keeps the exact block: the bake would round a box off behind its ledges.
      yield;core.geometry=new T.BufferGeometry().copy(core.geometry);
      yield;rockPart(core,ROCK.natural,'Raft crossing rock core');
      yield;continue;
    }
    yield;if(b===d.palm.path||(b.kind==='mouth'&&b.x-O===-48&&b.z===1))continue; // Shared threshold surface below.
    yield;if(courtFit&&b===courtMouth){
      yield;const edge=b.x-O+b.w/2,w=edge-courtFit.x;
      // Retain the room base behind the concrete. No legacy slab reaches
      // under the outdoor approach, where its y=8 face fought the plaza.
      yield;box(g,0x1c354b,edge-w/2,b.h-b.thickness/2,b.z,w,b.thickness,b.d);
      yield;continue;
    }
    yield;if(b===d.palm.returnWall||b===d.hillside.nookReturn){
      yield;rockPart(box(g,0xb46e46,b.x-O,b.h-b.thickness/2,b.z,b.w,b.thickness,b.d),ROCK.natural,'Palm stone cheek and return');
      yield;continue;
    }
    yield;if(b.kind==='wall'&&b.h===21&&(
       b.x-O===-16&&b.z===66&&b.w===4.4&&b.d===30||
       b.x-O===10&&b.z===67.5&&b.w===6&&b.d===33)){
      // Retain the entire buried foundation and far return in both paths.
      yield;const west=b.x<O,end=west?61:83,base=b.h-b.thickness;
      yield;box(g,palette.wall,b.x-O,(base+7.76)/2,(51+end)/2,b.w,7.76-base,end-51);
      yield;box(g,palette.wall,b.x-O,21-b.thickness/2,(end+b.z+b.d/2)/2,b.w,b.thickness,b.z+b.d/2-end);
      yield;box(ticketRock,palette.wall,b.x-O,(21+7.76)/2,(51+end)/2,b.w,21-7.76,end-51);
      yield;continue;
    }
    yield;if(b.kind==='pumpWall'&&b.w===2&&Math.abs(b.x-O-d.works.site.dx-144)<.001){
      yield;box(transferSlab,palette.pumpWall,b.x-O,b.h-b.thickness/2,b.z,b.w,b.thickness,b.d);
      yield;continue;
    }
    // The two guard-room returns have lift pockets above the deck. Only split
    // their render boxes. The original solids still bound the six-unit lane.
    yield;if(b.kind==='pumpWall'&&b.x-O-d.works.site.dx===74&&b.w===1&&b.h===31&&b.thickness===31&&
      (b.z-d.works.site.dz===-18&&b.d===8||b.z-d.works.site.dz===-7&&b.d===2)){
      const side=b.d===8?-1:1;
      yield;box(g,palette.pumpWall,b.x-O,10,b.z,1,20,b.d);
      yield;box(g,palette.pumpWall,b.x-O,25.5,b.z+side*.75,1,11,b.d-1.5);
      yield;continue;
    }
    // The far bank of the raft crossing is open where its tree is planted (raft-tree-bed.js).
    yield;if(b===d.hillside.far){bankCore(g,palette[b.kind]??white,b.x-O,b.h,b.z,b.w,b.thickness,b.d);continue}
    yield;const platform=box(b.kind==='reeds'?nursery.backup:b===d.orange.summit.land||b===d.orange.summit.deck?summitFurniture:g,b===d.corridor.north?0x91694e:b===d.corridor.leg||b.kind==='mouth'&&Math.abs(b.x-O-66.3)<.001?0x1c354b:palette[b.kind]??white,b.x-O,b.h-b.thickness/2,b.z,b.w,b.thickness,b.d);
    // The new jump room has a full opaque north wall. Match only the
    // exact box just emitted into this same shell, never the bored west
    // partition, glazing, other walls or movable interior platforms.
    yield;if(b.kind==='pumpWall'&&b.x-O-d.works.site.dx===179&&b.z-d.works.site.dz===-7&&b.w===28&&b.d===2&&b.h===40&&b.thickness===40){
      const origin=O+d.works.site.dx,z0=d.works.site.dz-6;
      pressureNorth={b,x0:origin+165,x1:origin+193,z0,z1:z0+36,
        walls:[{z:z0,x0:origin+165.1,x1:origin+192.9,y0:.1,y1:39.9}]};
    }
    // The exact solid coolant deck is part of the same static opaque shell.
    // Do not use the rail, glass, movable platforms or any other deck.
    yield;if(b===d.works.deck&&b.kind==='pumpDeck'&&b.w===88&&b.d===16&&b.h===20&&b.thickness===20&&b.x-O===113&&b.z===20){
      galleryDeck={b,y:20,x0:b.x-43.9,x1:b.x+43.9,z0:b.z-7.9,z1:b.z+7.9};
      yield;updateChannels=galleryChannels(platform,d.works,live,finishAsset);
    }
    // These two authored pump-wall boxes are uninterrupted opaque solids,
    // not the roof, gates, glass, destructible wall or any arbitrary collider.
    yield;if(b.kind==='pumpWall'&&b.x-O===118&&b.w===82&&b.d===2&&b.h===33&&b.thickness===33&&(b.z===11||b.z===65))
      galleryOccluders.push({b,z:b.z===11?12:64,x0:b.x-40.9,x1:b.x+40.9,y0:.10,y1:32.90});
    if(b.kind==='pumpWall'&&b.x-O===73&&b.z===11&&b.w===12&&b.d===2&&b.h===33&&b.thickness===33)
      galleryExtension=b;
    // Match only the four original solid arena walls/returns. The
    // destructible gate, ceiling and later interior scenery are excluded.
    yield;if(b.kind==='pumpWall'&&b.h===33&&!b.arenaPart){
      yield;const {dx, dz}=d.works.site, A=d.works.arena413, lx=b.x-O-dx,lz=b.z-dz,near=(a,v)=>Math.abs(a-v)<.001;
      yield;if(A&&near(lz,(A.outer[2]+A.inner[2])/2)&&near(b.w,A.outer[1]-A.outer[0]))
        arenaSolid.push({b,z:A.camera.z0,x0:b.x-b.w/2+.1,x1:b.x+b.w/2-.1,y0:.1,y1:32.9});
      else if(A&&near(lx,(A.inner[1]+A.outer[1])/2)&&near(b.d,A.outer[3]-A.outer[2]))
        arenaSolid.push({b,x:A.camera.x1,z0:b.z-b.d/2+.1,z1:b.z+b.d/2-.1,y0:.1,y1:32.9});
      else if(A&&near(lx,(A.outer[0]+A.inner[0])/2)&&near(lz,(A.outer[2]-22)/2))
        arenaSolid.push({b,x:O+dx+A.inner[0],z0:b.z-b.d/2+.1,z1:b.z+b.d/2-.1,y0:.1,y1:32.9});
      else if(A&&near(lx,(165+A.inner[1])/2)&&near(lz,(-8+A.outer[3])/2))
        arenaSolid.push({b,z:b.z-b.d/2,x0:b.x-b.w/2+.1,x1:b.x+b.w/2-.1,y0:.1,y1:32.9});
    }
    yield;if(b.kind==='pumpWall'&&b.x-O===68&&b.w===2&&(
        b.z===25&&b.d===26&&b.h===20&&b.thickness===20||
        b.z===22&&b.d===20&&b.h===32&&b.thickness===12))westGallery.push(b);

    // The control-deck core shares the north cheek's exact +Z plane
    // (x69..79, z38). Keep its deck, all other faces and the collision.
    // Until the optional export succeeds, draw the exact original lower
    // inner rectangle in the same fallback group as the two cheek boxes.
    yield;if(b.kind==='pumpDeck'&&b.x-O===74&&b.z===33&&b.w===10&&b.d===10&&b.h===20&&b.thickness===20){
      yield;const old=platform.geometry,next=old.clone(),ix=[],norm=old.attributes.normal;
      yield;for(let k=0;k<old.index.count;k+=3){
        yield;const a=old.index.getX(k),b=old.index.getX(k+1),c=old.index.getX(k+2);
        yield;if(norm.getZ(a)>.999&&norm.getZ(b)>.999&&norm.getZ(c)>.999)continue;
        yield;ix.push(a,b,c);
      }
      yield;if(ix.length===old.index.count-6){
        yield;next.setIndex(ix);yield;next.clearGroups();yield;platform.geometry=next;
        yield;part(g,new T.PlaneGeometry(10,.5),platform.material,74,19.75,38);
        yield;part(thresholdFallback,new T.PlaneGeometry(10,19.5),platform.material,74,9.75,38);
      }
    }

    // Two geological retaining masses north/west of the gap. These are
    // not the Filter Works envelope, ticket/Canyon or any surface tiles.
    yield;if(b.kind==='wall'&&b.z<d.bankEdge-.7&&b.h>=30)rockPart(platform,ROCK.high,'Old north/west Gap wall core');
    yield;if(b.kind==='wall'&&((b.x-O===-12.5&&b.z===82)||(b.x-O===-10&&b.z===90)||(b.x-O===0&&b.z===98)))
      rockPart(platform,ROCK.natural,'Practice approach sandstone rock cores');

    yield;if(b===d.palm.court.apron)palmStone.cap(platform,0xe7bb89);
    yield;if(b===d.hillside.terrace){
      // Replace just the terrace lid in the Palm paving draw, before insetting the wall.
      yield;palmStone.cap(platform,0,true);
      // The panels stand in front of the south face. Keep it solid behind the lift.
      yield;const p=platform.geometry.attributes.position;
      yield;for(let i=0;i<p.count;i++)if(p.getZ(i)>0)p.setZ(i,.5-INSET/b.d);
      yield;rockPart(platform,ROCK.natural,'Raft crossing rock core',true);
      yield;box(g,0xd9c3a4,d.hillside.lift.x-O,(b.h+12)/2-.03,b.z+b.d/2-INSET/2-.004,5.1,b.h-12.06,INSET);
    }
    yield;if(b.kind==='entry'&&b.x===O)entryStone.cap(platform,0,true);
  }})();
  yield;const returnBake=bake(returnFallback);
  // The entry court wears the return leg's own powder coat, so the two
  // lengths answer the same light. Either one may be ready first.
  let entryLining=null,returnFinish=null;
  const entryInterior=worksEntryInterior(finishAsset);
  const matchEntry=()=>{if(entryLining&&returnFinish)entryLining.material=returnFinish};
  yield;parkAsset('WorksReturn',kit=>{
    if(!kit.getObjectByName('ServiceReturn'))return;
    kit.traverse(m=>{
      if(!m.isMesh)return;
      m.castShadow=true;
      if(!m.material.emissive?.getHex())returnFinish=m.material;   // the steel, not its light strips
    });
    const turn=kit.getObjectByName('Turn_header');
    measuredTightMesh(turn);
    // Fitted to this exact export's board. A changed model keeps its own.
    if(turn?.geometry.index?.count===44292){
      gaugeBoard(kit,returnFinish);
      let lamps;kit.traverse(m=>{if(m.isMesh&&m.material.emissive?.getHex())lamps=m});
      entryInterior.fitReturn(kit,turn,lamps);
      entryInterior.gloss(returnFinish,.5);
    }
    live.add(kit);retireBakedFallback(returnFallback,returnBake);matchEntry();
  },'0.594.0-dev');
  yield;if(thresholdWalls.length){
    yield;const thresholdBake=bake(thresholdFallback);
    yield;if(thresholdWalls.length===2)parkAsset('WorksThresholdSteel',kit=>{
      const m=kit.getObjectByName('ThresholdSteel');
      let count=0;kit.traverse(o=>{if(o.isMesh)count++});
      if(!m?.isMesh||!m.geometry.attributes.color||count!==1)return;
      kit.updateMatrixWorld(true);
      const q=new T.Box3().setFromObject(kit);
      if(Math.abs(q.min.x-65)>.01||Math.abs(q.max.x-79)>.01||
         Math.abs(q.min.z-32)>.01||Math.abs(q.max.z-54)>.01||
         Math.abs(q.min.y)>.01||Math.abs(q.max.y-25)>.01)return;
      kit.name='Pump Hall · formed threshold steel';
      m.receiveShadow=true;m.castShadow=true;
      entryInterior.gloss(m.material,.42);
      live.add(kit);retireBakedFallback(thresholdFallback,thresholdBake);
    },'0.594.0-dev');
  }
  // The original collision slab remains under the fitted throat.
  yield;const hallFloor=d.works?.hall;
  yield;if(hallFloor&&hallFloor.x-O===72&&hallFloor.z===43&&hallFloor.w===14&&hallFloor.d===10&&hallFloor.h===8)
    fitHallFloor(live,finishAsset);
  // One closed plinth cut to the same perimeter as the walking surface.
  yield;const court=d.palm.court, foodWater=foodSplashView(live,court,finishAsset);
  yield;let showFoodVendors=()=>{};
  yield;yield* (function*(){{
    yield;const shape=new T.Shape();
    yield;court.outline.forEach(([x,z],i)=>i?shape.lineTo(x,-z):shape.moveTo(x,-z));
    yield;shape.closePath();
    yield;const y=court.floor.h;
    yield;part(g,new T.ExtrudeGeometry(shape,{depth:y+8,bevelEnabled:false}),0xc99a70,0,-8,0).rotation.x=-Math.PI/2;
    // Independent loading stand-ins, all on the final footprints. Only
    // the private merged meshes are disposable, never shared primitive paint.
    yield;const wall=group(live,0,y,0),front=group(live,0,y,0),spare=group(live,0,y,0);
    function seal(container){
      const merged=bake(container);
      return ()=>{container.removeFromParent();merged.geometry.dispose();merged.material.dispose()};
    }
    yield;for(const b of court.guards)
      box(wall,0xca8452,b.x-O,(b.h-y)/2,b.z,.8,b.h-y,b.len+.22).rotation.y=b.angle;
    yield;const row=court.shops,k=court.kit;
    yield;box(wall,0xc77b49,row.x-O,6.8,row.z,row.w,13.6,row.d);
    yield;box(wall,0xc77b49,-95,6.8,-57,2.8,13.6,14);
    yield;for(const [i,x] of [-80,-68.7,-57.4].entries()){
      yield;const tint=[0xbd4936,0x36a8b1,0xf2a633][i];
      yield;box(front,0xb77945,x,1.72,-56.63,5.92,3.44,4.90);
      yield;box(front,tint,x,3.73,-56.63,6.46,.64,5.64);
      yield;box(front,0x50372c,x,1.98,-54.15,4.8,1.52,.09);
      yield;box(front,0xffdb91,x,1.14,-53.97,5.25,.17,.34);
      yield;box(front,tint,x,3,-53.82,5.38,.25,1.03);
    }
    yield;for(const b of court.vendorColliders){
      yield;if(!b.name||!/^Restaurant|^Terrace |^Palm Terrace|^Cafe chair/.test(b.name))continue;
      yield;const h=b.h-y;
      yield;box(front,b.name.includes('glazed')?0x477478:0x9e6039,b.x-O,h/2,b.z,b.w,h,b.d);
    }
    yield;box(front,0x2e867e,-88.85,4.02,-35.5,9.4,.67,20.3);
    yield;for(const [x,z] of court.cafes){
      yield;rod(front,0xf2af51,x,3,z,.22,.61,1.82);
      yield;rod(front,0x714428,x,1.57,z,.075,3.14);
      yield;rod(front,0xb4753f,x,.84,z,.91,.12);
    }
    yield;court.tables.forEach(([x,z,color])=>{
      rod(spare,0xb96e36,x,k.tableH-.06,z,k.tableR,.12);
      rod(spare,0x784528,x,k.shadeH/2,z,.08,k.shadeH);
      shade.umbrella(x,y+k.shadeH-.91,z,k.shadeR*.97,.85,'Food Court picnic umbrellas');
      shade.rod([x,y,z],[x,y+k.shadeH,z],.075,'Food Court parasol poles',5);
      shade.round(x,y+k.tableH-.06,z,k.tableR*.96,k.tableR*.96,.115,'Food Court tables',12);
      for(const side of [-1,1]){
        shade.box(x+side*k.seat,y+k.seatH-.055,z,k.seatD,.10,k.seatL,'Food Court picnic seats');
        shade.box(x,y+k.seatH-.055,z+side*k.seat,k.seatL,.10,k.seatD,'Food Court picnic seats');
      }
      rod(spare,color,x,k.shadeH-.47,z,.067,.94,k.shadeR);
      for(const side of [-1,1]){
        for(const swap of [false,true]){
          const slat=(along,h,w,d,height)=>box(spare,0xa66536,
            x+(swap?along:side*k.seat),h,z+(swap?side*k.seat:along),swap?w:d,height,swap?d:w);
          slat(0,k.seatH-.05,k.seatL,k.seatD,.1);
          for(const end of [-.72,.72])slat(end,.22,.15,.19,.44);
        }
      }
    });
    yield;const clearWall=seal(wall),clearFront=seal(front),clearPicnic=seal(spare);
    yield;loadCourtPicnic(model=>{
      if(model.children.length!==6)return;
      model.position.y=y;
      for(const p of model.children){
        const i=court.oldTables.findIndex(([x,z])=>Math.hypot(x-p.position.x,z-p.position.z)<.06);
        if(i>=0){p.position.x=court.tables[i][0];p.position.z=court.tables[i][1]}
        p.material.shadowSide=T.BackSide;
      }
      live.add(model);clearPicnic();
    });
    yield;parkAsset('FoodCourtCompleteStrata',kit=>{
      const stone=kit.getObjectByName('FoodCourtFormed');
      let mask=stone?.geometry?.getAttribute('_rock');
      if(!mask||mask.count!==stone.geometry.attributes.position.count)return;
      // Retain the existing visible wall until the exact authored geometry is complete.
      // Slice the remodel work rather than doing it all on the GLB-load frame.
      const trace=globalThis.__assetTrace;if(trace)trace.pending++;
      let stamp=performance.now();
      const mark=()=>{const end=performance.now();if(trace){trace.events.push({name:'Food Court return build',phase:'install',start:stamp,end,ms:end-stamp});if(trace.events.length>600)trace.events.shift()}};
      const yieldSlice=async()=>{mark();await new Promise(r=>setTimeout(r,0));stamp=performance.now()};
      yieldSlice.needed=()=>performance.now()-stamp>=5;
      void (async()=>{
        await yieldSlice();
        stone.geometry=await foodCourtReturn(stone.geometry,yieldSlice);mask=stone.geometry.getAttribute('_rock');
        const types=new Uint8Array(mask.count);
        for(let i=0;i<mask.count;i++)types[i]=mask.getX(i)>.5?ROCK.natural:0;
        stone.material.shadowSide=T.BackSide;stone.castShadow=stone.receiveShadow=true;
        stoneSkin(stone,types,'Food Court back and perimeter · fitted freestanding Blender strata',undefined,.24,true);
        stone.name='Food Court · paired continuous sandstone';measuredTightMesh(stone);
        kit.position.y=y;stationaryRoot(kit);live.add(kit);clearWall();court.formedReady=true;
        // This exact, stationary perimeter spans several sightlines. Keep the
        // original full draw until its five shared-buffer cells are ready.
        if((stone.geometry.index?.count??stone.geometry.attributes.position.count)===186276)
          void staticSpatialBatchSliced(stone,24,'Food Court perimeter cells',stone.geometry.attributes.position.version);
      })().catch(error=>{if(trace)trace.failures.push({name:'Food Court return build',error:String(error).slice(0,120)});console.warn('Keeping Food Court wall fallback',error)}).finally(()=>{mark();if(trace)trace.pending--});
    },'0.605.0-dev');
    // Disjoint components of the same export. Never replace the shell,
    // even on Photo Flight pullback. Request small fittings before arrival.
    yield;let fronts=false,requested=false,details,band=-1;
    function prepareDetails(){
      requested=true;
      palmTerraceVendors(live,y,root=>{details=root},'CourtDetails','0.1448.0-dev');
    }
    yield;palmTerraceVendors(live,y,root=>{
      courtTimber(root);fitCourtPlanters(root,true);fronts=true;clearFront();
      if(warmArt)prepareDetails();
    },'CourtFronts','0.1448.0-dev');
    yield;showFoodVendors=eye=>{
      if(!fronts)return;
      const d2=(eye.x-O+71)**2+(eye.z+42)**2+(eye.y-y)**2;
      if(!requested&&d2<89**2)prepareDetails();
      if(!details)return;
      // Sorted connected components, from fascia trim down to cutlery.
      // The far shell remains intact. A small dead band prevents flicker.
      const range=Math.sqrt(d2),next=T.MathUtils.clamp(Math.ceil((85-range)/4),0,9);
      if(next===band||band>=0&&Math.abs(85-range-(band-.5)*4)<3)return;
      band=next;details.visible=band>0;
      if(band)details.traverse(m=>{
        const limits=m.geometry?.userData.detailBands;
        if(limits){m.visible=limits[band-1]>0;m.geometry.setDrawRange(0,limits[band-1])}
      });
    };
  }})();
  // Both landings, tread centres and handrails use the authored walk profile.
  yield;const H=d.hillside,skyBlue=0x8fd3f4;
  yield;{
    yield;const r=H.slope,x=r.x-O,top=r.z-r.d/2,bottom=r.z+r.d/2;
    yield;const run=r.footZ-r.headZ,depth=run/16;
    // The lower landing already has a field surface at the gate.
    yield;box(g,palette.trail,x,4,(bottom+r.footZ)/2,r.w,8,bottom-r.footZ);
    // Recessed cores only. The laid stone over both flights is palm-steps.js.
    yield;box(g,0x7d4c2e,x,5.96,(top+r.headZ)/2-.07,r.w,11.92,r.headZ-top-.14);
    yield;for(let i=0;i<16;i++){
      yield;const z=r.footZ-(i+.5)*depth,y=r.topAt(r.x,z);
      yield;box(g,0x7d4c2e,x,y/2-.04,z-.14,r.w,y-.08,depth);
    }
    yield;for(const side of [-1,1]){
      yield;const u=x+side*3.92;
      yield;box(g,skyBlue,u,11.05,(r.footZ+r.headZ)/2,.12,.12,Math.hypot(run,4)).rotation.x=Math.atan2(4,run);
      yield;for(let j=0;j<=4;j++){
        yield;const z=r.footZ-j*run/4;
        yield;rod(g,skyBlue,u,r.topAt(r.x,z)+.5,z,.065,1.12);
      }
    }
  }
  // Palm River only. Hold the two old parts per site outside the permanent
  // rock bake until the shared, two-tier Forest kit has validated.
  yield;const palmTrees=[];
  function palmTree(x,y,z,species,yaw,rise,spread,groveHeight){
    const backup=new T.Group(),h=groveHeight??4;
    rod(backup,0x8a6a3e,x,y+h/2,z,groveHeight ? .24 : .25,h);
    if(!groveHeight)ball(backup,0x4f9d49,x,y+4.4,z,1.6,.8,1.6);
    else ball(backup,0x4f9d49,x,y+h,z,2,1.25,2);
    palmTrees.push([backup,species,x,y,z,yaw,spread,rise]);
  }
  yield;palmTree(RAFT_TREE.x,RAFT_TREE.root,RAFT_TREE.z,'Spire',.37,.616,.426);
  yield;palmTree(-118,22,-62,'Fig',1.49,.665,.455);
  yield;palmTree(-104,22,-52,'Spire',-1.75,.638,.50);
  yield;yield* palmRidgeSteps(g,parkAsset,nursery);
  yield;const westSlope=palmWestBank(live,H.palmCoping);
  yield;palmHorizon(g,nursery);
  yield;const {pockets,face:planterWall,conduits}=serviceBanks(g,H,O);
  yield;const crossingWalls=raftPanels(live);
  crossingFinish(crossingWalls,finishAsset);
  mountLiftPlanters(crossingWalls,pockets,planterWall,shade);
  mountLiftConduits(crossingWalls,conduits,planterWall,shade);
  yield;staffGateRock(live);
  yield;palmSteps(live,H.slope,d.staff.steps,O);
  yield;{
    const m=live.getObjectByName("Palm River · staff stair");
    if(m?.geometry.index?.count===76014&&!m.castShadow)void staticSpatialBatchSliced(m,16,"Staff stair cells");
  }

  // Powered lift: a mast and rails on the terrace face, rising from the far bank.
  yield;const L=H.lift,lx=L.x-O;
  yield;const car=group(live,lx,L.low,L.z);
  yield;const serviceFoot=group(car);
  yield;box(serviceFoot,navy,0,-.23,0,L.w,.46,L.d);
  yield;box(serviceFoot,amber,0,-.03,0,3.7,.064,3.7);
  // Service chute (v0.31): ride-maintenance infrastructure. Rafts climb an incline of big
  // metal rollers out of the east intake, float across the flat, deeper transfer section
  // (moving glints), and slip out under the low outlet housing with its hazard stripes.
  yield;const CH=H.chute,F=CH.feed,FL=CH.flat,OUT=CH.outlet,cz=(CH.z0+CH.z1)/2,cd=CH.z1-CH.z0;
  yield;const steel=0x9aa4b0,hazard=0xffc21a,wall=0x6c7684;
  yield;const chuteMat=new T.MeshPhongMaterial({color:0x27a9cf,transparent:true,opacity:.78,shininess:90});
  yield;const fw=FL.x1-CH.x0;
  // v0.375 visual-only pass: the crossing water is a translucent sheet (the park's ripple-glint
  // look, bank-matched colours) over a submerged roller floor. It adds no collision, support or
  // hazard: the rafts, banks, reel, cable and fall recovery read only the unchanged beds.
  // A mapped material is skipped by bake(), so the sheet keeps its transparency.
  yield;const floorTop=H.chuteBed.h,sheetMid=(FL.x1+CH.x0)/2,sheetW=cd-.58;
  yield;const glints=(()=>{
    const n=128,px=new Uint8Array(n*n*4),w=2*Math.PI/n;
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      // Tileable crests: two crossing integer-frequency waves, thresholded into short streaks.
      const a=Math.sin(w*(3*x+2*y)+1.7*Math.sin(w*(x-2*y))),b=Math.sin(w*(2*x-5*y)+1.2*Math.cos(w*(4*x+y)));
      const crest=Math.max(0,a+b-1.15)/.85,trough=Math.max(0,-a-b-1.3)/.7;
      const k=(y*n+x)*4,tone=Math.round(222+33*crest-34*trough);
      px[k]=Math.min(255,tone-6*trough);px[k+1]=Math.min(255,tone+4);px[k+2]=Math.min(255,tone+3);px[k+3]=Math.round(255*crest);
    }
    const tex=new T.DataTexture(px,n,n,T.RGBAFormat);
    tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;
    tex.generateMipmaps=true;tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
    tex.repeat.set(fw/7,sheetW/7);tex.needsUpdate=true;return tex;
  })();
  // One two-sided surface. Sample the crest mask again at each lane's actual flow
  // speed, feather across dividers, and break up the wash against the coping.
  yield;const sheetMat=new T.MeshPhongMaterial({color:0x38c1da,map:glints,transparent:true,opacity:.57,
    side:T.DoubleSide,shininess:72,specular:0x669aaa});
  yield;sheetMat.forceSinglePass=true;yield;sheetMat.defines={USE_UV:1};
  yield;const currents={value:new T.Vector3()},extent={value:new T.Vector2(fw,sheetW)};
  yield;sheetMat.customProgramCacheKey=()=>'raft-crossing-current';
  yield;sheetMat.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{currents,extent});
    shader.fragmentShader='uniform vec3 currents; uniform vec2 extent;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      vec2 p=vUv*extent;
      vec4 ripple=texture2D(map,vMapUv);
      float lane=vUv.y*3.;
      float shift=mix(mix(currents.x,currents.y,smoothstep(.93,1.07,lane)),
                      currents.z,smoothstep(1.93,2.07,lane));
      float flecks=texture2D(map,vec2(p.x*.14+shift,p.y*.65+.09*ripple.a)).a;
      float edge=min(p.y,extent.y-p.y);
      float wash=(1.-smoothstep(.015,.18,edge))*(.12+.45*ripple.a+.3*flecks);
      float foam=(wash+.28*flecks*smoothstep(.0,.6,ripple.r))*smoothstep(.0,.6,min(p.x,extent.x-p.x));
      diffuseColor.rgb=mix(diffuseColor.rgb*ripple.rgb,vec3(.76,.975,1.),foam);
      diffuseColor.a+=foam*.25;
    `);
  };
  yield;const chuteSheet=part(g,new T.PlaneGeometry(fw,sheetW),sheetMat,sheetMid,CH.surface,cz);
  yield;chuteSheet.rotation.x=-Math.PI/2;yield;chuteSheet.castShadow=false;
  yield;chuteSheet.name='Raft crossing water';
  // The flat hull rides at feed.high before bob and load. Allow for the
  // trough of the wave plus a loaded ground pound. Keep the real bed below.
  yield;const baseY=floorTop-.55,rollerRadius=CH.rollerBed.radius,rollerY=CH.rollerBed.top-rollerRadius;
  yield;for(const z of [CH.z0+.15,CH.z1-.15]){
    yield;box(g,0x4f6a74,sheetMid,(baseY+CH.top-.1)/2,z,fw,CH.top-.1-baseY,.3);
    yield;box(g,navy,sheetMid,rollerY,z+Math.sign(cz-z)*.21,fw,.55,.25);
  }
  yield;box(g,0x173343,CH.x0+.05,(baseY+CH.surface)/2,cz,.1,CH.surface-baseY,cd-.6);
  yield;box(g,0x324a60,FL.x1-.05,(baseY+F.high-.45)/2,cz,.1,F.high-.45-baseY,cd-.6);
  yield;{
    yield;const step=CH.rollerBed.step,count=Math.floor((fw-1.2)/step)+1;
    yield;const drum=new T.CylinderGeometry(rollerRadius,rollerRadius,sheetW-.18,16).rotateX(Math.PI/2);
    yield;const bed=new T.InstancedMesh(drum,new T.MeshPhongMaterial({color:0xffffff,shininess:28,specular:0x2a414e}),count);
    yield;const m=new T.Matrix4(),c=new T.Color();
    yield;for(let i=0;i<count;i++){
      yield;m.makeTranslation(CH.x0+.7+i*step,rollerY,cz);yield;bed.setMatrixAt(i,m);
      yield;bed.setColorAt(i,c.setHex(i%4===0?0xe0ad44:i%2?0x849ca8:0x9aadb6));
    }
    yield;bed.instanceMatrix.needsUpdate=bed.instanceColor.needsUpdate=true;
    yield;bed.castShadow=false;yield;bed.receiveShadow=true;yield;bed.name='Raft crossing floor rollers';
    yield;live.add(bed);
  }
  // Intake pool at the foot of the incline, below bank level.
  yield;part(g,new T.BoxGeometry(2.6,8.2-6.5,cd),chuteMat,F.x1-1.3,(8.2+6.5)/2,cz).castShadow=false;
  yield;for(const z of [CH.z0,CH.z1])box(g,0xd9d2c3,(FL.x1+CH.x0)/2,CH.top-.1,z,fw,.2,.3);
  // Roller incline: a steel frame under a row of large rollers spanning the chute.
  yield;const run=Math.hypot(F.x1-F.x0,F.high-F.low),mid=(F.x0+F.x1)/2,midY=(F.low+F.high)/2;
  yield;box(g,0x4a5563,mid,midY-.55,cz,run,.3,cd-.2).rotation.z=CH.tilt;
  yield;for(const z of [CH.z0+.25,CH.z1-.25]){
    // Industrial sidewalls from the frame up to bank level, with a beam along the top.
    yield;box(g,wall,mid,(F.low+CH.top)/2-.6,z,F.x1-F.x0,CH.top-F.low+.8,.3);
    yield;box(g,navy,mid,CH.top+.05,z,F.x1-F.x0,.18,.4);
  }
  // Open steel grating, with the long bars running downhill and dark
  // cross-bearers. The high end ties into the intake wall.
  yield;const cover=group(g,mid,CH.coverAt(mid),cz);
  yield;cover.rotation.z=Math.atan2(CH.coverAt(F.x1)-CH.coverAt(F.x0),F.x1-F.x0);
  yield;const length=(F.x1-F.x0)/Math.cos(cover.rotation.z);
  yield;grating(cover,length,cd,steel,true);
  yield;const rollers=[];yield;let rollerMaster=null;
  yield;for(let s=.55;s<run-.2;s+=1.05){
    yield;const x=F.x1-s*Math.cos(CH.tilt),y=F.low-s*Math.sin(CH.tilt)-.42;
    yield;const roller=group(live,x,y,cz);
    // The seven drums have byte-identical local vertices and identical finish.
    // Share one immutable mesh kit; each group keeps its own original spin.
    if(rollerMaster){roller.add(rollerMaster.clone());rollers.push(roller);continue}
    yield;rod(roller,steel,0,0,0,.42,cd-.7).rotation.x=Math.PI/2;
    yield;for(const dz of [-CH.pitch,CH.pitch])box(roller,navy,0,.42,dz,.12,.1,.5);
    yield;for(const dz of [-1,1])rod(roller,0x3b4250,0,0,dz*(cd/2-.3),.18,.3).rotation.x=Math.PI/2;
    // Keep the bearings inside the old hub radius at the two bank walls.
    yield;for(const side of [-1,1]){
      yield;const z=side*(cd/2-.55);
      yield;rod(roller,navy,0,0,z,.425,.32).rotation.x=Math.PI/2;
      yield;rod(roller,hazard,0,0,z-side*.16,.425,.1).rotation.x=Math.PI/2;
    }
    yield;const bakedRoller=bake(roller);
    if(bakedRoller?.geometry.attributes.position.count===1752&&roller.children.length===1)rollerMaster=bakedRoller;
    yield;rollers.push(roller);
  }
  yield;for(const dx of [-2,2])rod(g,navy,mid+dx,CH.top+1.45,CH.z1+.4,.08,2.9);
  // Outlet housing: a heavy lintel down to just above raft height over three narrow slots.
  yield;const hz=H.housing,hb=hz.h-hz.thickness;
  yield;box(g,0x2e3d55,OUT.x0+(OUT.x1-OUT.x0)/2,(hz.h+hb)/2,cz,OUT.x1-OUT.x0,hz.thickness,cd);
  yield;for(const z of [CH.z0+.2,CH.z1-.2])box(g,hazard,OUT.x1+.05,(hz.h+hb)/2,z,.1,hz.thickness,.3);
  yield;for(let i=0;i<18;i++)box(g,i%2?navy:hazard,OUT.x1+.03,hb+.3,CH.z0+(i+.5)*cd/18,.06,.6,cd/18);
  yield;for(const L of CH.lanes)for(const dz of [-CH.pitch/2,CH.pitch/2]){
    // Pillars between the slots, down into the water.
    box(g,0x2e3d55,OUT.x1-.6,(hb+6.5)/2,L.z+dz,1.2,hb-6.5,.32);
  }
  yield;for(const L of CH.lanes)box(g,0x10161f,OUT.x1-1.6,(hb+CH.surface)/2,L.z,.1,hb-CH.surface,2.6);
  yield;dischargeCases(live,H,finishAsset);
  // Bank railings beside the rollers and the outlet: yellow posts and a top rail.
  yield;for(const r of [...H.railings,...CH.dividers]){
    yield;const top=x=>r.topAt?r.topAt(r.x+x):r.h;
    yield;const angle=Math.atan2(top(r.w/2)-top(-r.w/2),r.w),base=r.h-r.thickness;
    yield;const rail=y=>box(g,hazard,r.x-O,y-.06,r.z,r.w/Math.cos(angle),.12,.16).rotation.z=angle;
    yield;rail(top(0));
    yield;if(r.extraRail)rail(top(0)-r.extraRail);
    // A lower runner joins the divider posts above the drums.
    yield;if(CH.dividers.includes(r))box(g,navy,r.x-O,base,r.z,r.w,.16,.14);
    yield;const posts=Math.ceil(r.w/1.2);
    yield;for(let j=0;j<=posts;j++){
      yield;const x=(j/posts-.5)*(r.w-.14),h=top(x)-base;
      yield;box(g,navy,r.x-O+x,base+(h-.12)/2,r.z,.1,h-.12,.1);
      yield;if(base>=CH.top){
        yield;box(g,steel,r.x-O+x,base+.05,r.z,.22,.1,.22);
        yield;box(g,hazard,r.x-O+x,base+h-.21,r.z,.123,.2,.125);
      }
    }
  }
  // Shared inflatable hulls. The recessed riding surface sits just below the
  // padded rim, with four webbing straps and grab handles on each boat.
  yield;const hulls=[];let hullPaintSource=null;
  for(let i=0;i<CH.lanes.length;i++){
    const f=new T.Group(),c=[0xffc21a,0x1686ee,0xff7038][i];
    // Only the padded rim differs between the three authored lane hulls.
    // Reuse the exact indexed position/normal buffers and triangle order;
    // keep each lane's colour attribute, material and independently culled
    // group. The legacy builder remains the fallback for changed topology.
    if(i>0&&i<3&&hullPaintSource){
      const {mesh,mask}=hullPaintSource,base=mesh.geometry,geometry=new T.BufferGeometry();
      for(const [name,attr] of Object.entries(base.attributes))if(name!=='color')geometry.setAttribute(name,attr);
      geometry.setIndex(base.index);
      const colour=base.attributes.color.clone(),tint=new T.Color(c);
      for(const at of mask)colour.setXYZ(at,tint.r,tint.g,tint.b);
      geometry.setAttribute('color',colour);
      geometry.boundingBox=base.boundingBox?.clone()??null;
      geometry.boundingSphere=base.boundingSphere?.clone()??null;
      const copy=mesh.clone();copy.geometry=geometry;copy.material=mesh.material.clone();
      f.add(copy);hulls.push(f);yield;continue;
    }
    rod(f,navy,0,-.94,0,1.13,.92);
    rod(f,white,0,-.14,0,.91,.27);
    for(const [y,colour] of [[-.81,navy],[-.32,c]]){
      ring(f,colour,0,y,0,1.01,.38).rotation.x=Math.PI/2;
    }
    ring(f,white,0,-.48,0,1.34,.045).rotation.x=Math.PI/2;
    for(let j=0;j<4;j++){
      const a=j*Math.PI/2,dx=Math.cos(a),dz=Math.sin(a);
      ring(f,navy,dx,-.31,dz,.39,.05).rotation.y=-a;
      box(f,white,dx,.145,dz,.11,.09,.43,.04).rotation.y=-a;
      for(const t of [-.18,.18])rod(f,navy,dx-t*dz,.09,dz+t*dx,.06,.14);
    }
    const hullBake=bake(f);yield* indexRaftHull(hullBake);hulls.push(f);
    if(i===0){
      const g=hullBake?.geometry,p=g?.attributes.position,colour=g?.attributes.color;
      if(g?.index?.count===21120&&p?.count===4301&&colour?.count===4301&&g.groups.length===0&&Object.keys(g.attributes).length===3&&g.attributes.normal?.count===4301){
        const yellow=new T.Color(c),r=Math.fround(yellow.r),v=Math.fround(yellow.g),b=Math.fround(yellow.b),mask=[];
        for(let j=0;j<colour.count;j++)if(colour.getX(j)===r&&colour.getY(j)===v&&colour.getZ(j)===b)mask.push(j);
        if(mask.length===407)hullPaintSource={mesh:hullBake,mask};
      }
    }
  }
  yield;const rafts=CH.rafts.map(r=>{
    const hull=hulls[CH.lanes.indexOf(r.lane)];
    const f=hull.clone();
    live.add(f);f.position.z=r.z;
    return [r,f];
  });
  // Keep the crossing and the chase camera clear. Mark the walkable span
  // along the bank, with the sign over the closed outlet railing.
  yield;for(const dx of [.3,3.7])rod(g,navy,OUT.x0+dx,CH.top+1,CH.z1+.4,.08,2);
  yield;for(let x=FL.x0+.5;x<FL.x1;x+=1)box(g,white,x,CH.top+.025,CH.z1+.16,.65,.05,.23);
  // Cable reel and lift outlet: slide-park.js's supply view, set on the meadow's height.
  // d.bank stays the gap platform, so the view sees the reel as its bank.
  // The reel's view only ever shows the raft cable; the gondola battery has its own. The shared
  // transfer is shown only when it is this cable's plug-in (supplyView checks its owner).
  yield;const supply=group(scene,0,0,0),cable=Object.create(d,{
    bank:{value:d.reel},carrying:{get:()=>d.carrying==='plug'&&!d.plugFrom?'plug':null},transfer:{get:()=>d.transfer}});
  yield;const supplies=supplyView(supply,supply,cable,scene,player);
  // v0.374 meadow cable pillar (the raft cable's rounded blocker): a rendered radius equal to the
  // cable's contact radius, a plinth and navy guard bands where the lead rubs.
  yield;if(d.cablePillar){
    yield;const P=d.cablePillar,px=P.x-O;
    yield;rod(g,0xe4c99a,px,P.base+P.height/2,P.z,P.r,P.height);
    // Leave the bottom 0.17 clear for the orange lead round the shaft.
    yield;rod(g,0xc9ab7c,px,P.base+.24,P.z,P.r+.075,.14);
    yield;rod(g,0xc9ab7c,px,P.base+P.height+.09,P.z,.26,.18,P.r+.1);
    yield;for(const y of [.32,.62])ring(g,navy,px,P.base+y,P.z,P.r+.015,.045).rotation.x=Math.PI/2;
  }
  // Reed pool: water that flashes when it zaps, round stones, the pedestal island, reeds.
  yield;const R=H.reeds,rw=R.water;
  yield;const reedMat=new T.MeshPhongMaterial({color:0x2a9fb8,transparent:true,opacity:.74,shininess:70,emissive:0x000000});
  // Metre-scale pigment break-up, baked into one small repeat. No reflection pass.
  yield;const ripple=document.createElement('canvas');yield;ripple.width=ripple.height=256;
  yield;const rc=ripple.getContext('2d');yield;rc.fillStyle='#207f8e';yield;rc.fillRect(0,0,256,256);
  yield;for(let j=0;j<650;j++){
    yield;const x=j*71.17%256,y=j*j*13.77%256;
    yield;rc.fillStyle=j%5?'rgba(6,70,91,.12)':'rgba(142,235,224,.25)';
    yield;for(const dx of [-256,0,256]){
      yield;rc.beginPath();yield;rc.ellipse(x+dx,y,2+10*(.5+.5*Math.sin(j)),.55+(j%5)*.19,.09*Math.cos(j*.33),0,Math.PI*2);yield;rc.fill();
    }
  }
  yield;const ripples=new T.CanvasTexture(ripple);yield;ripples.wrapS=ripples.wrapT=T.RepeatWrapping;
  yield;ripples.repeat.set(.105,.105);yield;ripples.colorSpace=T.SRGBColorSpace;
  yield;reedMat.map=ripples;yield;reedMat.color.set(0xffffff);yield;reedMat.opacity=.82;yield;reedMat.side=T.DoubleSide;
  yield;const reedOutline=new T.Shape();
  yield;[[-124,65],[-91.9,65],[-91.9,66],[-39,66],[-39,114],[-124,114]].forEach(([x,z],i)=>reedOutline[i?'lineTo':'moveTo'](x,z));
  yield;const wellHole=new T.Path();yield;wellHole.absarc(-62,92,13.18,0,Math.PI*2,true);yield;reedOutline.holes.push(wellHole);
  yield;const poolGeo=new T.ShapeGeometry(reedOutline,48).rotateX(-Math.PI/2);
  yield;part(live,poolGeo,reedMat,0,rw.surface,0).castShadow=false;
  yield;part(g,poolGeo,paint(0x266867),0,rw.h,0);
  // The same collision outline remains visible even during a cold asset fetch.
  yield;const shallows=group(live);
  yield;for(const b of R.route){
    yield;const boundary=new T.Shape();
    // The ridge's low ground bends round the hill, so it is drawn from its own outline.
    yield;if(b.outline)b.outline.forEach(([x,z],j)=>boundary[j?'lineTo':'moveTo'](x-b.x+O,b.z-z));
    else for(let j=0;j<32;j++){
      const a=j*Math.PI/16;
      let lo=0,hi=b.radius*1.25;
      for(let k=0;k<9;k++){
        const r=(lo+hi)/2;
        if((b.shore||b.contains)(b.x+r*Math.cos(a),b.z+r*Math.sin(a)))lo=r;else hi=r;
      }
      boundary[j?'lineTo':'moveTo'](lo*Math.cos(a),-Math.min(lo*Math.sin(a),(b.plan?.seam??Infinity)-b.z));
    }
    yield;const rock=new T.ExtrudeGeometry(boundary,{depth:.48,bevelEnabled:false});
    yield;part(shallows,rock.rotateX(-Math.PI/2),paint(0xdcb77a),b.x-O,21.52,b.z);
  }
  yield;{
    // The ridge's own outline, lifted to its collision height.
    yield;const b=R.ridge,plan=new T.Shape(b.outline.map(([x,z])=>new T.Vector2(x,-z)));
    yield;const hill=new T.ExtrudeGeometry(plan,{depth:3.5,bevelEnabled:false}).rotateX(-Math.PI/2),v=hill.attributes.position;
    yield;for(let i=0;i<v.count;i++)if(v.getY(i)>1)v.setY(i,b.topAt(O+v.getX(i),v.getZ(i))-18.5);
    yield;hill.computeVertexNormals();yield;part(shallows,hill,paint(0xdcb77a),0,18.5,0);
  }
  yield;for(const b of R.walls)box(shallows,0xaf784f,b.x-O,b.h-b.thickness/2,b.z,b.w,b.thickness,b.d);
  yield;for(let z=-115;z<-65;z+=2){
    yield;const under=R.inGate(z)?R.arch.base:18,top=R.spine.h;
    yield;box(shallows,0xa9744d,R.spineX(z),(under+top)/2,z,2*R.spineW(z),top-under,2.1);
  }
  yield;{
    yield;const plan=new T.Shape(R.divide.outline.map(([x,z])=>new T.Vector2(x,-z)));
    yield;part(shallows,new T.ExtrudeGeometry(plan,{depth:14,bevelEnabled:false}).rotateX(-Math.PI/2),paint(0xa9744d),0,18,0);
    yield;const f=R.fence;
    yield;for(let u=-7;u<12;u+=2){
      yield;const b=box(shallows,0xa9744d,f.x+u*f.ux,30.2,f.z+u*f.uz,2.1,7.6,2*R.brow.wide(u));
      yield;b.rotation.y=-Math.atan2(f.uz,f.ux);
    }
  }
  yield;for(const b of R.trunks)part(shallows,new T.CylinderGeometry(b.r*.8,b.r,7,10),paint(0x6b4a33),b.x-O,25.5,b.z);
  yield;part(shallows,new T.CylinderGeometry(13.2,13.2,4.2,64,1,true),new T.MeshPhongMaterial({color:0xb18464,side:T.DoubleSide}),-62,20.36,-92);
  yield;let quick=bake(shallows);
  // Each fixed run and the lamps on its terminals, lit together by the relay.
  yield;let runs=null,pondSpineProof=()=>null;
  yield;parkAsset('ReedwaterPassage',root=>{
    // Keep the complete original fallback visible while the authored asset is
    // prepared in bounded event-loop jobs. All children are committed together
    // in the original order, with identity local transforms, once finished.
    const trace=globalThis.__assetTrace,loads=globalThis.joelParkAssets;
    if(trace)trace.pending++;if(loads)loads.pending++;
    const stage=new T.Group();stage.add(root);
    let started=performance.now(),committed=false;
    const mark=name=>{const end=performance.now();if(trace){trace.events.push({name:'Reedwater '+name,phase:'install',start:started,end,ms:end-started});if(trace.events.length>600)trace.events.shift()}};
    const slice=async name=>{
      mark(name);
      await new Promise(resolve=>{
        if(typeof MessageChannel!=='function'){setTimeout(resolve,0);return}
        const channel=new MessageChannel();let finished=false;
        const done=()=>{if(finished)return;finished=true;clearTimeout(timer);channel.port1.close();channel.port2.close();resolve()};
        // Same posted-task yield, with the startup builder's bounded
        // fallback for embedded/occluded WebKit tabs.
        const timer=setTimeout(done,60);channel.port1.onmessage=done;channel.port2.postMessage(0);
      });
      started=performance.now();
    };
    slice.needed=()=>performance.now()-started>=5;
    void (async()=>{
      const isles=R.route.map(b=>b.plan).filter(Boolean),meshes=[];
      root.traverse(m=>{if(m.isMesh)meshes.push(m)});
      await slice('prepare');
      for(const m of meshes){
        if(/^Shoals/.test(m.name)){await bendIsles(m,isles,R.bed,[R.ridge.outline,R.lowLanding.outline],slice);await slice(m.name+' bend')}
        else if(/^Planting/.test(m.name)){await bendPlanting(m,isles,R.bed,slice);await slice(m.name+' bend')}
      }
      for(const m of meshes){
        if(/^(Scalloped|South_spill|Shoals)/.test(m.name))
          stoneSkin(m,ROCK.wet,'Reedwater',(g,i)=>m.userData.rock?m.userData.rock[i]:g.attributes.color.getX(i)>g.attributes.color.getY(i),0,true);
        if(/^Banyan_bark/.test(m.name))m.castShadow=true;
        if(m.name==='Banyan_bark'){await terminalFig(m,isles.find(s=>s.seed===3),slice);await slice('terminal fig')}
      }
      const nextRuns=[['Link','Fixed_line',()=>R.relay.stage>0,[0,.2,.13]],['Feed','Feed_line',()=>R.relay.feed,[.22,.13,0]]].map(([name,cable,on,glow])=>{
        const line=root.getObjectByName(cable);
        if(line?.isMesh)line.material=line.material.clone();
        return {on,line,glow,live:root.getObjectByName(name+'_live'),dead:root.getObjectByName(name+'_dead')};
      });
      await slice('stone and terminals');
      stage.add(await pondGrowth(R,O,slice));await slice('pondGrowth');
      stage.add(await isleGrass(root,R,O,slice));await slice('isleGrass');
      for(const m of meshes)if(/^Planting/.test(m.name)){await roundReeds(m,isles,slice);await slice(m.name+' round')}
      const compactPond=async(mesh,expected,minRemoved,name)=>{
        for(const _ of compactClippedStoneSteps(mesh,expected,minRemoved))
          if(performance.now()-started>=2)await slice(name+' compact');
      };
      const northBank=await pondBank(stage,slice);await compactPond(northBank,32598,5000,'north');await slice('pondBank');
      const crown=root.getObjectByName('Canopy_east');if(crown)await leafFig(crown,undefined,name=>slice("north "+name));await slice('leafFig north');
      if(crown)await leafFig(crown,SOUTH_FIG,name=>slice("south "+name));await slice('leafFig south');
      const south=await pondSouth(stage,slice);compactClippedStone(south,11232,2000);await slice('pondSouth');
      const divide=await pondDivide(stage,slice);await compactPond(divide,14226,2000,'pondDivide');await slice('pondDivide normals');
      const arch=await pondArch(stage,slice);await compactPond(arch,13177,2000,'pondArch');await slice('pondArch normals');
      await pondNorthwest(stage,slice);await slice('pondNorthwest normals');
      await pondNose(stage,divide,d,slice);await slice('pondNose merge');
      // After pondSouth: the wall stone and its camera grid are fitted to the authored vines.
      if(crown)await leafIvy(crown,undefined,slice);await slice('leafIvy');
      // Last: the wall's stone was fitted around the authored reeds and stays exactly as it was.
      const marsh=root.getObjectByName('Planting_west');if(marsh)await roundGateReeds(marsh,slice,root.getObjectByName('Canopy_west'));await slice('gate reeds');
      for(const m of meshes)if(m.name==='Planting_east'||m.name==='Planting_west')await finishBulrushes(m,slice);
      await removePondChevrons(root.getObjectByName('Gate_steel')?.geometry,slice);
      // Certification reads the original exact geometry bytes; its returned
      // callback checks the actual attached world transform at render time.
      await slice('gate cleanup');
      const proof=pondSpineOccluders(root.getObjectByName('Scalloped_banks'),O);
      await slice('spine proof');
      await reedwaterCrownShadowsSliced(root,slice);
      await slice('crown shadow seal');
      pondLinkDepth(root);
      for(const child of stage.children)if(child===root||child.name==='Pond floor and growth'||child.name==='Pond island grass')stationaryRoot(child);
      live.add(...stage.children.slice());runs=nextRuns;pondSpineProof=proof;
      shallows.visible=false;if(quick){quick.geometry.dispose();shallows.remove(quick);quick=null;}committed=true;await slice('commit');
      // Only the fully fitted opaque Reedwater meshes below have measured
      // frustum savings; all leaf, island and stone surveys have completed.
      // Their whole source geometry remains the adaptive fallback.
      // Surveys overlap; cells are built and attached in this listed order.
      // A failed or skipped batch still passes the turn on.
      let canopyReady=null,turn=null;
      for(const [name,count,size] of [["Shoals_route",105402,32],["Canopy_east",86400,32],["Planting_east",80043,24],["Planting_west",79188,16]]){
        const m=root.getObjectByName(name);
        if(m?.parent===root&&m.geometry.index?.count===count&&!m.castShadow){
          const ready=staticSpatialBatchSliced(m,size,"Reedwater settled cells",0,turn);
          if(name==='Canopy_east')canopyReady=ready;
          turn=ready.catch(error=>{console.warn('Reedwater settled cells',error)});
        }
      }
      // Measure only final, stationary index streams. Keep the existing whole/cell decision.
      for(const m of meshes){
        if(slice.needed())await slice('range bounds');
        if(m.parent===root)await reedwaterRangesSliced(m,slice);
      }
      if(canopyReady){
        await slice('range bounds');
        const cells=await canopyReady;started=performance.now();
        for(const m of cells?.children??[])await reedwaterRangesSliced(m,slice);
      }
      mark('range bounds');

    })().catch(error=>{if(trace)trace.failures.push({name:'Reedwater staged install',error:String(error).slice(0,120)});console.warn('Keeping procedural Reedwater',error)})
      .finally(()=>{if(!committed)stage.clear();if(trace)trace.pending--;if(loads){loads.pending--;loads.done++}});
  },'reedwater-feedrim-1');
  // Knotted wire with an actual submerged opening below the short screens.
  yield;const twine=document.createElement('canvas');yield;twine.width=twine.height=64;
  yield;const ctx=twine.getContext('2d');yield;ctx.strokeStyle='#194452';yield;ctx.lineWidth=4;
  yield;ctx.moveTo(0,0);yield;ctx.lineTo(64,64);yield;ctx.moveTo(0,64);yield;ctx.lineTo(64,0);yield;ctx.stroke();
  yield;const gauze=new T.CanvasTexture(twine);yield;gauze.wrapS=gauze.wrapT=T.RepeatWrapping;yield;gauze.colorSpace=T.SRGBColorSpace;
  yield;const netMat=new T.MeshBasicMaterial({map:gauze,transparent:true,depthWrite:false,side:T.DoubleSide});
  yield;const net=(geo,w,h,x,y,z)=>{
    const uv=geo.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*Math.round(w*2.8),uv.getY(i)*h*2.8);
    part(live,geo,netMat,x,y,z).castShadow=false;
  };
  yield;net(new T.CylinderGeometry(13.08,13.08,7.8,96,1,true),82,7.8,-62,26.35,-92);
  yield;for(const s of R.screens){yield;const base=rw.surface,tall=26.315-base;yield;net(new T.PlaneGeometry(s.d,tall).rotateY(Math.PI/2),s.d,tall,s.x-O,base+tall/2,s.z)}
  yield;{
    yield;const f=R.fence,wide=f.to-f.from,base=rw.surface,tall=26.315-base,u=(f.from+f.to)/2;
    yield;net(new T.PlaneGeometry(wide,tall).rotateY(-Math.atan2(f.uz,f.ux)),wide,tall,f.x+u*f.ux,base+tall/2,f.z+u*f.uz);
  }
  // Use a shared strip for every segment so the forks stay legible on small screens.
  yield;const forks=9,segments=7,bolt=new T.Object3D();
  yield;const flash=new T.InstancedMesh(new T.BoxGeometry(1,.035,.064),
    new T.MeshBasicMaterial({color:0xfffcaf}),forks*segments);
  yield;live.add(flash);yield;flash.frustumCulled=false;
  function electricity(){
    const cable=d.washing;
    const charge=cable?Math.min(1,Math.max(0,(cable.t-.08)/.1),Math.max(0,(.78-cable.t)/.31)):0;
    sheetMat.emissive.setRGB(.38*charge,.26*charge,.015*charge);
    const intensity=charge||d.zap;
    flash.visible=!!intensity;
    if(!flash.visible)return;
    const {x,z}=cable??d.toss;
    const age=cable?cable.t:d.toss.age;
    const water=cable?cable.water:rw;
    const phase=Math.floor(age*13);
    for(let i=0;i<forks;i++){
      const a=i*2*Math.PI/forks+.1*phase;
      let px=x-O,pz=z;
      for(let j=0;j<segments;j++){
        const r=(j+1)*.56*intensity,offset=.34*Math.sin(i*37+j*91+phase*7);
        const nx=Math.max(water.x-O-water.w/2,Math.min(water.x-O+water.w/2,x-O+r*Math.cos(a+offset)));
        const nz=Math.max(water.z-water.d/2,Math.min(water.z+water.d/2,z+r*Math.sin(a+offset)));
        bolt.position.set((nx+px)/2,water.surface+.055,(nz+pz)/2);
        bolt.rotation.y=-Math.atan2(nz-pz,nx-px);
        bolt.scale.x=Math.hypot(nx-px,nz-pz)+.035;bolt.updateMatrix();
        flash.setMatrixAt(i*segments+j,bolt.matrix);
        px=nx;pz=nz;
      }
    }
    flash.instanceMatrix.needsUpdate=true;
  }
  // Service hatch in the end wall. Only the entrance point and timing belong
  // to the encounter, so another land can supply a different exterior.
  yield;const {mouth}=R.encounter,chuteX=mouth.x-O;
  yield;const hatch=group(g,chuteX,mouth.y,mouth.z);
  yield;pondHatchFrame(hatch,finishAsset);
  yield;const door=group(live,chuteX,mouth.y+.46,mouth.z+.12);
  yield;for(let i=0;i<7;i++)box(door,i%2?0x748ca0:steel,0,(i-3)*.34,0,3.05,.33,.14,.035);
  yield;const beacon=ball(live,amber,chuteX,mouth.y+2.6,mouth.z,.23,.29,.23);
  yield;indexSmallFixed(bake(door),'Pond hatch door');
  function updateHatch(){
    const {age,released}=R.encounter;
    const open=released?Math.min(1,age/.5,Math.max(0,(2.4-age)/.55)):0;
    door.scale.y=1-.99*open;
    door.position.y=mouth.y+.46+1.19*open;
    beacon.material=paint(!released?navy:age<2.4?(Math.floor(age*6)%2?amber:tomato):mint);
  }
  // The gondola battery: slide-park.js's supply view again, seated at the station.
  yield;const gondolaCell=Object.create(d.cell,{carrying:{get:()=>R.relay.stage===4&&d.carrying==='battery'?'battery':null},transfer:{get:()=>d.transfer}});
  yield;const cellView=supplyView(supply,supply,gondolaCell,scene,player,{dockYaw:Math.PI/2,restYaw:Math.PI-.35});
  yield;const wetKit=group(supply);
  // The relay presentation group is already hidden outside the pond and
  // relayView returns before drawing the leads. Hidden cells cannot enter
  // colour or shadow passes; recompute normally on the first visible frame.
  wetKit.updateMatrixWorld=function(force){
    if(this.visible)T.Group.prototype.updateMatrixWorld.call(this,force);
  };

  // The slot has no lead of its own. The connector models stand in for the leads' docks.
  yield;const slotView=supplyView(wetKit,wetKit,R.relay.slot,scene,player);
  yield;const leadViews=[R.relay.first,R.relay.second].map((u,i)=>
    supplyView(wetKit,wetKit,u,scene,player,{powered:()=>i?R.relay.stage===4:R.relay.feed}));
  yield;const vaultSite=group(live,R.pedestal.x-O,22,R.pedestal.z),vault=group(vaultSite),glassHood=group(vault);
  yield;ring(vault,navy,0,.06,0,.7,.08).rotation.x=Math.PI/2;
  yield;const crystal=new T.MeshPhongMaterial({color:0x8befff,transparent:true,opacity:.24,shininess:100,depthWrite:false});

  yield;for(const x of [-1,1])for(const z of [-.9,.9])rod(glassHood,navy,x,.9,z,.063,1.62);
  yield;for(const y of [.085,1.74])box(y>1?glassHood:vault,navy,0,y,0,2.28,.17,2.08,.07);
  yield;box(glassHood,hazard,0,1.83,0,2.1,.065,1.91,.03);
  yield;bake(glassHood);
  yield;part(glassHood,new T.BoxGeometry(2.03,1.58,1.83),crystal,0,.89,0).castShadow=false;
  yield;const stripe=box(slotView.parts.cell,0xff9c24,0,.213,0,.703,.086,.366,.025);
  yield;let trimmed=false;
  // Battery seated, fixed feed live, second cable plugged in.
  yield;const lamps=[()=>R.relay.stage>0,()=>R.relay.feed,()=>R.relay.second.connected]
    .map((on,i)=>[on,box(vault,tomato,(i-1)*.62,.13,1.048,.46,.09,.045,.016)]);
  // The authored case opens towards the pond. The simple box above only covers a cold fetch.
  yield;let caseArt=null,frog=null;
  yield;parkAsset('PondVault',model=>{
    caseArt=pondVault(model,finishAsset?.visor);model.rotation.y=Math.PI;
    lamps.forEach((entry,i)=>entry[1]=caseArt.lamps[i]);
    // Only the rigid base and frame. Visor, latch, glazing and indicators stay as authored.
    for(const name of ['Frame_brass','Frame_cream','Frame_enamel','Frame_gasket','Frame_ochre','Frame_steel']){
      const m=model.getObjectByName(name);
      if(baked&&m?.parent?.name==='Frame'&&m.castShadow&&!m.material.transparent)m.userData.fixedSun=true;
    }
    vaultSite.add(model);vault.removeFromParent();caseArt.update(R.relay.open);
  },'0.670.0-dev');
  yield;parkAsset('PondFrog',model=>{frog=pondFrog(live,model,finishAsset?.visor,d.crowd.contact)},'0.670.0-dev');
  yield;const markTarget=targetOutline();
  function relayView(s){
    const n=R.relay.stage;
    if(!trimmed&&slotView.parts.kit&&leadViews.every(v=>v.parts.kit)){
      trimmed=true;
      wetKit.traverse(o=>{if(o.isMesh)o.castShadow=false});
      // The glass case's terminal, as seen from the terrace. A sibling of the socket preserves the original target outline, plug seat and status lamps.
      const socket=leadViews[1].parts.kit.socket,casing=pondTerminalCasing(finishAsset);
      casing.position.copy(socket.position);casing.quaternion.copy(socket.quaternion);socket.parent.add(casing);
      // Only distance culling hides this group. Keep the fixed terminals
      // cached while the park supply parent is visible.
      if(baked)wetKit.parkSunCullParent=wetKit.parent;
      pondRelayDepth(wetKit,slotView.parts.kit.dock,leadViews.map(v=>v.parts.kit.socket),casing);
    }
    stripe.visible=!!slotView.parts.kit;
    if(runs)for(const v of leadViews)if(v.parts.kit)v.parts.kit.dock.visible=false;
    if(runs)for(const r of runs){
      const on=r.on(),k=on?1+.3*Math.sin(5*s.time):0;
      if(r.live)r.live.visible=on;
      if(r.dead)r.dead.visible=!on;
      r.line?.material.emissive?.setRGB(r.glow[0]*k,r.glow[1]*k,r.glow[2]*k);
    }
    glassHood.visible=R.relay.open<1;
    caseArt?.update(R.relay.open);
    frog?.update(s.time,player.x-O,player.y,player.z,s.resetId);
    for(const [on,lamp] of lamps)lamp.material=paint(on()?mint:tomato);
    ripples.offset.set(.013*s.time,.005*s.time);
    wetKit.visible=!!(player.z< -20&&player.x<O+12||s.scout||s.ride);
    if(!wetKit.visible){markTarget(null);return}
    slotView(1,undefined,undefined,false,s);
    for(const v of leadViews){v(1,undefined,undefined,false,s);v.parts.cell.visible=false}
    const {slot,first,second}=R.relay,held=[first,second].find(u=>u.ownsPlug()),lead=first.connected?second:first;
    // Same target order as before, now naming the drawn item instead of a spot on the floor.
    const [view,item]=n===4?[cellView,d.carrying==='battery'?'dock':'cell']:
      held?[leadViews[held===first?0:1],'socket']:
      n===0?[slotView,slot.carrying?'dock':'cell']:[leadViews[lead===first?0:1],'plug'];
    // Nothing is marked while a battery or plug is moving between the hands and its seat.
    markTarget(d.cell.installed||d.toss||d.transfer?null:view.parts.kit?.[item],s.time);
  }
  // v0.47 Palm River guest area and Staff Only route.
  yield;const SF=d.staff,steelWhite=0xf4f7fa,wire=new T.MeshPhongMaterial({color:0xc9d3db,transparent:true,opacity:.42,side:T.DoubleSide});
  // Behind the discharge housing, climb against the far rock. The
  // high return comes through the north eave above both gondola wires.
  yield;yield* (function*(){{
    yield;const rack=group(g),drum=new T.CylinderGeometry(.245,.245,2.86,8);
    yield;const {joints,runs}=returnBelt(cz);
    yield;for(let i=1;i<joints.length;i++){
      yield;const [[x,y,z],[X,Y,Z]]=runs[i-1],dx=X-x,dz=Z-z;
      yield;const flat=Math.hypot(dx,dz),len=Math.hypot(flat,Y-y),yaw=Math.atan2(dx,dz);
      yield;const slope=-Math.atan2(Y-y,flat),ux=dz/flat,uz=-dx/flat;
      yield;const bend=i>1;
      yield;if(bend){
        yield;const [x,y,z]=joints[i-1];
        yield;box(rack,navy,x,y-.27,z,3.16,.5,3.16);
        yield;box(rack,hazard,x,y+.02,z,3.22,.13,3.22);
        yield;part(rack,new T.CylinderGeometry(1.44,1.44,.15,16),steel,x,y+.13,z);
      }
      yield;const run=len;
      yield;for(const side of [-1,1]){
        yield;const t=.5;
        yield;for(const [col,h,w,r] of [[navy,-.2,.21,.58],[hazard,.14,.22,.12]]){
          yield;const rail=box(rack,col,x+t*dx+side*ux*1.48,y+t*(Y-y)+h,z+t*dz+side*uz*1.48,w,r,run+.12);
          yield;rail.rotation.set(slope,yaw,0,'YXZ');
        }
      }
      yield;const count=Math.max(1,Math.floor(run/.6));
      yield;for(let j=0;j<count;j++){
        yield;const t=(j+.5)/count;
        yield;part(rack,drum,j%4?steel:0x617e99,x+t*dx,y+t*(Y-y),z+t*dz).rotation.set(0,yaw,Math.PI/2,'YXZ');
      }
    }
    // Formed underframe on the two climbs guests see from the launch terrace.
    yield;palmReturnFrame(rack,runs.slice(2),joints[3],.76,{navy,steel,brace:skyBlue});
    // Braced piers face across each belt. The final overhang hangs
    // from the roof so the stair and the cabin approach remain clear.
    yield;for(const [x,y,z,base,angle] of [[-141.15,17.3,cz,2,Math.PI/2],[-149,22.4,cz,2,0],
        [-149,23.4,-21.2,12,0],[-149,24,-14,12,0],[-145.8,34.2,-4.5,12,.76]]){
      yield;const pier=group(rack,x,y,z);yield;pier.rotation.y=angle;
      yield;box(pier,navy,0,(base-y-.58)/2,0,.34,y-base-.58,.36);
      yield;box(pier,steel,0,-.62,0,3.04,.25,.38);
      yield;for(const side of [-1,1])box(pier,skyBlue,side*.6,-1.24,0,.15,1.7,.19).rotation.z=-side*.78;
      yield;bake(pier).castShadow=false;
    }
    // Suspend the inlet upstream of the cross-table, out of the transfer lane.
    yield;for(const side of [-1,1])box(rack,steel,-139.8+side*1.05,35.25,1.58-side*1.04,.13,2.5,.13);
    // Enclose the unseen return hand-off at the back of the outlet.
    yield;const hood=group(rack,joints[0][0],joints[0][1],cz);
    yield;hood.rotation.z=-Math.atan2(10.2,15.7-1.54);
    yield;for(const side of [-1,1])box(hood,navy,0,.4,side*1.64,4,1.98,.2);
    yield;box(hood,steel,0,1.42,0,4.1,.2,3.48);
    yield;box(hood,navy,1.91,.38,0,.2,2.05,3.32);
    yield;box(hood,hazard,-2,1.29,0,.12,.19,3.46);
    yield;bake(hood).castShadow=false;
    yield;const transferRack=bake(rack);transferRack.castShadow=false;
    if(transferRack.geometry.attributes.position.count===15924)indexStaticStone(transferRack,100000,160000);
  }})();
  // Keep the structural wall cores behind the guest-facing sandstone.
  yield;gardenWall(g,SF,O);
  yield;for(const b of SF.walls.slice(3)){
    yield;if(b===SF.walls[5]||b===SF.walls[6]||b===SF.walls[7])continue;
    yield;const lo=b.h>20?6:12,back=b===SF.walls[3]||b===SF.walls[4];
    // The north divider's end stops behind the near bank ledges.
    yield;const trim=b===SF.walls[4]?.3:0;
    yield;box(g,back?0xb4704b:0x6f9f55,b.x-O-trim/2,(b.h+lo)/2,b.z,b.w-trim,b.h-lo,b.d);
    yield;if(!back)box(g,0x5c8a46,b.x-O,b.h-.15,b.z,b.w+.12,.3,b.d+.12);
  }
  // Flat stock and square posts, batched separately for a matte finish.
  yield;{
    yield;const steel=group(live,0,0,0),black=0x171b20;
    yield;for(const {x,z,X,Z,base,top} of d.hillside.lawnFence){
      yield;const length=Math.hypot(X-x,Z-z),n=Math.ceil(length/4.7),pitch=length/n;
      yield;const upright=(t,y,w,h,c=black)=>box(steel,c,x+t*(X-x),y,z+t*(Z-z),w,h,w);
      yield;for(let i=0;i<=n;i++){
        yield;upright(i/n,(base+top)/2,.17,top-base);
        yield;upright(i/n,top,.2,.05,0x25292c);
      }
      yield;for(const h of [base+.13,top-.14]){
        yield;box(steel,black,(x+X)/2,h,(z+Z)/2,Math.abs(x-X)||.105,.105,Math.abs(z-Z)||.105);
      }
      yield;const count=Math.round(pitch/.218);
      yield;for(let i=0;i<n*count;i++)if(i%count)upright(i/(n*count),(base+top)/2,.044,top-base-.25);
    }
    yield;const mesh=bake(steel);
    yield;mesh.material.shininess=6;yield;mesh.material.specular.setHex(0x121212);
    yield;if(mesh.geometry.attributes.position.count===14328){mesh.userData.fixedDetailIndex=true;indexSmallFixed(mesh);}
    yield;const plate=label(live,'',-99.45,9.97,5.011,2.04,.99,'#16191a');
    yield;plate.rotation.y=Math.PI;
    yield;const ctx=plate.material.map.image.getContext('2d');
    yield;ctx.fillStyle='#16191a';yield;ctx.fillRect(0,0,512,112);
    yield;ctx.strokeStyle='#c2c7c4';yield;ctx.lineWidth=3;yield;ctx.strokeRect(6,3,500,106);
    yield;ctx.fillStyle='#208b56';yield;ctx.fillRect(61,54,390,3);
    yield;ctx.scale(1,.46);yield;ctx.fillStyle='white';yield;ctx.font='bold 49px system-ui';
    yield;ctx.fillText('RESTRICTED AREA',256,66);yield;ctx.fillText('STAFF ONLY',256,177);
  }
  // Guest steps up from the trail: treads over a solid flight.
  yield;{
    // Original top elevations and breaks. One continuous surface replaces
    // the individually cut bricks, including the old double row at z=-6.
    yield;const h=8.019,warm=0xecbd90,verge=0xd9a47b;
    yield;palmStone.rect(-108,-100,-10,-6,h,warm);
    yield;palmStone.rect(-108,-49,-6,-2,h,warm);
    yield;palmStone.rect(-108,-53,-2,5,h,warm);
    // Follow the existing splayed edge, corner bevel and Service Nook
    // setback. The darker two-course border uses the same field texture.
    yield;const rim=[[-96,-64],[-85,-65.5],[-49,-65.5],[-49,-6],[-83,-6],
      [-83,-20],[-94,-20],[-94,-45],[-96,-55]];
    yield;const inner=[[-94.2,-62.02],[-84.85,-63.26],[-50.8,-63.26],[-50.8,-6],[-83,-6],
      [-83,-20],[-92.2,-20],[-92.2,-45.18],[-94.2,-55.18]];
    yield;for(const i of [0,1,2,6,7,8]){
      yield;const j=(i+1)%rim.length;
      yield;palmStone.quad(rim[i],inner[i],inner[j],rim[j],h,verge);
    }
    // The west pocket stops at the nook roof, keeping the passage clear.
    yield;for(const [a,b,c] of T.ShapeUtils.triangulateShape(inner.map(([x,z])=>new T.Vector2(x,z)),[])){
      yield;const [p,q,r]=[inner[a],inner[b],inner[c]];
      yield;palmStone.triangle(p,r,q,h,warm);
    }
    yield;const st=SF.steps,x0=-114,x1=-108,n=10;
    yield;for(let i=0;i<n;i++){
      yield;const xa=x0+i*(x1-x0)/n,xb=xa+(x1-x0)/n,top=st.topAt(O+(xa+xb)/2,0);
      yield;const back=i?.14:0;
      yield;box(g,0x7d4c2e,(xa+xb-back-.14)/2,(top+3.92)/2,st.z,xb-xa+back-.14,top-4.08,st.d);
    }
    yield;for(const z of [st.z-st.d/2+.15,st.z+st.d/2-.15]){
      yield;const len=Math.hypot(6,4),rail=box(g,skyBlue,-111,11.05,z,len,.12,.12);yield;rail.rotation.z=-Math.atan2(4,6);
      yield;for(const x of [-113.6,-111,-108.4]){
        // The south return now clears the foot post. Seat its top inside
        // the sloping beam while keeping the base on the original kerb.
        const base=st.topAt(O+x,0),dx=x-rail.position.x;
        const h=z>st.z&&dx>0?rail.position.y+dx*Math.tan(rail.rotation.z)-base:1.1;
        rod(g,skyBlue,x,base+h/2,z,.06,h);
      }
    }
  }
  yield;const guestEdge=(t,v)=>{
    const blend=t*t*(3-2*t),bend=Math.sin(Math.PI*t)**2;
    const inner=-6+3*blend+3.05*bend,outer=5-4*blend+2.65*bend;
    return [-114-14.4*t,inner+(outer-inner)*v];
  };
  // A wide guest path that bends across the meadow from the steps to the stair gate.
  yield;{
    // Retain the curved edging and its lift. Cut through the running
    // bond at the verge instead of pinching six tiles into a narrow turn.
    yield;for(let i=0;i<32;i++){
      yield;const a=i/32,b=(i+1)/32;
      yield;const band=(v0,v1,h,c)=>palmStone.quad(guestEdge(a,v0),guestEdge(b,v0),
        guestEdge(b,v1),guestEdge(a,v1),h,c);
      yield;band(0,1,12.018,0xb48660);
      yield;for(const v of [0,.958])band(v,v+.042,12.044,i%4?0xf2ca9c:0xdca474);
      yield;band(.042,.958,12.032,0xeabb8b);
    }
    yield;const shore=pondCoping(d.hillside,palmStone);
    yield;pondEntrance(live,d,shore);compactClippedStone(live.getObjectByName('Food Court · upper sandstone relief'),27030);
    yield;raftKerb(palmStone);
    yield;shore.draw(g,pondTerrace,finishAsset);
    yield;yield* palmLawnSteps(live,lawnBeds,O,guestEdge,d.hillside.lawn,westSlope);
    mineSocket(live.getObjectByName('Palm approach turf'),d.mine);
  }
  // Stair tower (reference: open switchback flights, small landings, light-blue stringers and
  // guardrails, visible treads, white columns and cross-bracing), wire-fenced to the bottom gate.
  let palmTowerParts;
  yield;yield* (function*(){{
    yield;const tower=group(g,0,0,0),pathArt=group(tower);tower.name="Palm tower frame";pathArt.name="Palm tower fallback flights";
    yield;const fittedParts=SF.stairs.slice(0,10);
    yield;for(const b of SF.stairs){
      yield;const flightArt=fittedParts.includes(b)?pathArt:tower;
      yield;if(SF.trays.includes(b))continue; // The launch shoes form the floor here.
      yield;const x=b.x-O;
      yield;if(b.flight){
        yield;const z0=b.z-b.d/2,z1=b.z+b.d/2,n=12;
        yield;for(let i=0;i<n;i++){
          yield;const zt=z0+(i+.5)/n*b.d,y=b.topAt(b.x,zt);
          yield;box(flightArt,0xd9dee3,x,y-.08,zt,b.w-.3,.16,b.d/n-.06);
          yield;shade.box(x,y-.095,zt,b.w-.33,.12,b.d/n-.067,'Palm stair tower treads');
          yield;box(flightArt,white,x,y+.005,zt-b.d/n/2+.08,b.w-.3,.03,.12);
        }
        yield;for(const side of [-1,1]){
          yield;const sx=x+side*(b.w/2-.08),ya=b.topAt(b.x,z0),yb=b.topAt(b.x,z1),len=Math.hypot(b.d,yb-ya),tilt=Math.atan2(yb-ya,b.d);
          yield;const st=box(flightArt,skyBlue,sx,(ya+yb)/2-.25,b.z,.16,.42,len);yield;st.rotation.x=-tilt;
          yield;const rail=box(flightArt,skyBlue,sx,(ya+yb)/2+1.05,b.z,.1,.1,len);yield;rail.rotation.x=-tilt;
          yield;for(const zz of [z0+.3,b.z,z1-.3])rod(flightArt,skyBlue,sx,b.topAt(b.x,zz)+.55,zz,.05,1.1);
        }
      }else{
        if(b===SF.stationDeck){
          yield;palmDeckBed(flightArt,b,O);
        }else{
          yield;box(flightArt,0xd9dee3,x,b.h-b.thickness/2,b.z,b.w,b.thickness,b.d);
          yield;box(flightArt,skyBlue,x,b.h-.45,b.z,b.w+.06,.2,b.d+.06);
        }
        yield;shade.box(x,b.h-b.thickness/2-.045,b.z,b.w-.04,b.thickness-.02,b.d-.04,'Palm stair tower landings');
      }
    }
    yield;for(const x of [-133.8,-128.8])rod(tower,steelWhite,x,(12+SF.turn.h)/2,-1.24,.16,SF.turn.h-12);
    yield;for(const [x,z] of [[-128.8,1.2],[-133.8,5.2]])rod(tower,steelWhite,x,17,z,.16,10);
    yield;for(const [ya,yb] of [[12.5,17.2],[17.2,12.5]]){
      yield;const len=Math.hypot(7.8,yb-ya),br=box(tower,steelWhite,-128.7,(ya+yb)/2,5.1,.08,.08,len);yield;br.rotation.x=-Math.atan2(yb-ya,7.8);
    }
    yield;const h=SF.turn.h;
    yield;const edge=(x,z,X,Z)=>{
      const len=Math.hypot(X-x,Z-z);
      for(const dy of [.55,1.05])box(tower,skyBlue,(x+X)/2,h+dy,(z+Z)/2,.09,.09,len).rotation.y=Math.atan2(X-x,Z-z);
      const n=Math.ceil(len/1.85);
      for(let j=0;j<=n;j++)rod(tower,skyBlue,x+(X-x)*j/n,h+.54,z+(Z-z)*j/n,.05,1.08);
    };
    yield;palmTower(g,SF,O,label,finishAsset);yield;const roof=g.getObjectByName("Palm station rail and roof");
    // Corrugated gable, supporting posts, braces and railings. The separate
    // switchback steps and landings already own silhouettes.
    if(roof?.children.length===2){
      enableSunCaster(roof.children[0],3000);enableSunCaster(roof.children[1],3592);
    }
    yield;edge(-133.9,1,-133.9,-1.3);yield;edge(-133.9,-1.3,-128.7,-1.3);yield;edge(-128.7,-1.3,-128.7,1);
    // Wire fencing up the sides: posts, top and bottom rails, see-through mesh panels.
    yield;const gateMesh=group(g,0,0,0);gateMesh.name="Palm tower fallback panels";
    // Keep the camera’s original traversal order while fitted kit loads.
    palmTowerParts=[tower,gateMesh,roof];
    yield;for(const b of SF.tower){
      yield;const x=b.x-O,long=b.w>b.d,len=long?b.w:b.d,mid=(12+b.h)/2;
      yield;part(gateMesh,new T.BoxGeometry(long?len:.04,b.h-12.3,long?.04:len),wire,x,mid+.15,b.z).castShadow=false;
      yield;for(const y of [12.3,18,b.h-.05])box(tower,skyBlue,x,y,b.z,long?len:.1,.1,long?.1:len);
      yield;for(let u=-len/2;u<=len/2+1e-6;u+=2)rod(tower,skyBlue,long?x+u:x,mid,long?b.z:b.z+u,.06,b.h-12);
    }
    yield;const flightBackup=bake(pathArt);yield;flightBackup.castShadow=false;
    yield;{const fixed=bake(tower);fixed.castShadow=false;enableSunCaster(fixed,3248);indexSmallFixed(fixed)}
    // Keep the textured finish out of the solid bake, but inside the
    // tower cutaway when the lens grazes the underside on the fourth flight.
    yield;palmDeck(tower,SF.stationDeck,O);
    // Only the five switchbacks, five turn surfaces and four static
    // wire panels get replaced. The moving gate, overhead room, Deck
    // and overlook still use the original animation/art ownership.
    yield;const fit=[[-130,3.75,2.8,5.5,15.33,0.4,12,15.33],[-131.3,7.75,5.4,2.5,15.33,0.4,null,null],[-132.7,3.75,2.6,5.5,18.67,0.4,18.67,15.33],[-131.3,-0.3,5.4,2.6,18.67,0.4,null,null],[-130,3.75,2.8,5.5,22,0.4,18.67,22],[-131.3,7.75,5.4,2.5,22,0.4,null,null],[-132.7,3.75,2.6,5.5,25.33,0.4,25.33,22],[-131.3,-0.2,5.4,2.4,25.33,0.4,null,null],[-130,3.75,2.8,5.5,28.66,0.4,25.33,28.66],[-131.3,7.85,5.4,2.7,28.66,0.4,null,null]];
    yield;const screened=[[-131.3,-3.2,6.2,0.4,21.33],[-128.4,6.9,0.4,11.8,21.33],[-131.1,12.6,6.2,0.4,21.33],[-134.2,4.6,0.4,16,21.33]];
    yield;const checks=(a,b)=>a.length===b.length&&a.every((d,i)=>d.every((x,j)=>x==null?b[i][j]==null:Math.abs(x-b[i][j])<.0002));
    yield;parkAsset('PalmSwitchback',kit=>{
      const measured=fittedParts.map(b=>[b.x-O,b.z,b.w,b.d,b.h,b.thickness,b.topAt?.(b.x,b.z-b.d/2)??null,b.topAt?.(b.x,b.z+b.d/2)??null]);
      if(!checks(fit,measured)||!checks(screened,SF.tower.map(b=>[b.x-O,b.z,b.w,b.d,b.h])))return;
      const shells=['SwitchbackLower','SwitchbackUpper','TowerPanels'].map(n=>kit.getObjectByName(n));
      if(shells.some(m=>!m?.isMesh||!m.geometry.attributes.color||!m.material.isMeshStandardMaterial))return;
      // Existing cheap tread/landing shadow casters still match precisely.
      // The open mesh panels don't become extra (or whole-face) casters.
      for(const piece of shells){piece.castShadow=false;piece.receiveShadow=true}
      kit.name='Palm switchback fitted kit';live.add(kit);
      pathArt.removeFromParent();gateMesh.removeFromParent();
      palmTowerParts=[kit,tower,roof];
      flightBackup.geometry.dispose();flightBackup.material.dispose();
      // Only panel geometry is private. Wire is also used by the stair gate.
      for(const m of gateMesh.children)m.geometry.dispose();
    },'0.1250.0-dev');
  }})();
  // The stair gate: wire-and-rail gate with a CLOSED sign; both go when the slide runs.
  yield;const stairGate=group(live,0,0,0);
  yield;{
    yield;const b=SF.stairGate,x=b.x-O;
    yield;part(stairGate,new T.BoxGeometry(.05,b.h-12.3,b.d),wire,x,(12+b.h)/2+.15,b.z).castShadow=false;
    yield;for(const y of [12.4,15,18,b.h-.1])box(stairGate,skyBlue,x,y,b.z,.12,.12,b.d);
    yield;for(const z of [b.z-b.d/2,b.z+b.d/2])rod(stairGate,navy,x,(12+b.h)/2,z,.1,b.h-12);
    yield;const closed=label(stairGate,'CLOSED',x+.12,14.2,b.z,2.6,.8,'#7a2418');yield;closed.rotation.y=Math.PI/2;
  }
  // Sandstone at the return beside the public stair.
  yield;{
    yield;const b=SF.shoulder;
    yield;const x=b.x-O;
    // The north face belongs to the near bank panels, the others to the staff gate ledges.
    yield;box(g,0xb4704b,x-INSET/2,(8+b.h)/2,b.z+.1-INSET/2,b.w-INSET,b.h-8,b.d-.2-INSET);
    // Guest stair, south return. Bond the meadow lip into the cliff behind
    // the pickets. The two low stones carry the original planting at the foot.
    // West, east, bed, crown, front, back, tilt and tint. The front steps
    // back from Z 5 at the corner post to clear the low fence at Z 5.14.
    const beds=[
      [-109.18,-107.74,7.72,8.42,5.26,6.03,-.06,0xc48f64],
      [-110.88,-108.76,7.68,9.10,5.25,6.44,-.08,0xb37a52],
      [-111.77,-109.02,8.77,9.91,5.47,6.63,.06,0xc28a5e],
      [-112.78,-110.49,9.58,10.62,5.12,6.31,.07,0xb57f57],
      [-110.84,-108.79,9.72,10.79,5.26,6.56,-.06,0xb9835c],
      [-113.67,-111.43,10.31,11.48,5.08,6.68,-.04,0xc08a62],
      [-111.78,-109.67,10.46,11.24,5.29,6.47,.08,0xad754f],
      [-109.96,-108.93,10.48,12.35,5.32,6.52,0,0xc18a5e],
      [-114.14,-111.65,11.17,11.99,5.12,6.52,0,0xb9835c],
      [-112.03,-109.66,10.99,11.99,5.26,6.59,0,0xc08a62]
    ];
    // Four rounded octagonal sections and two fans per stone. Keep the
    // shell's original 640 triangles so its settled indexing still applies.
    const rim=[[.12,0],[.86,0],[1,.18],[1,.76],[.87,1],[.16,1],[0,.82],[0,.23]];
    for(const [k,[a,b,lo,hi,front,back,tilt,tint]] of beds.entries()){
      const P=[],I=[],stone=new T.BufferGeometry();
      const point=(u,v,t,inset)=>{
        const wave=Math.sin(2.4*k+3*u+v);
        const x=a+(b-a)*u+(1-2*u)*inset+.04*wave*(t-.5);
        const z=front+(back-front)*v+(1-2*v)*inset+.028*(1+wave);
        const y=lo+(hi-lo)*t+tilt*(2*u-1)-.035*wave*wave;
        P.push(x,y,z);
      };
      for(const [t,cut] of [[.025,.105],[.20,0],[.79,.018],[.965,.11]]){
        for(const [u,v] of rim)point(u,v,t,cut);
      }
      point(.5,.5,0,0);point(.5,.5,1,0);
      for(let i=0;i<8;i++){
        const j=(i+1)%8;
        I.push(32,i,j,33,j+24,i+24);
        for(let r=0;r<24;r+=8)I.push(r+i,r+i+8,r+j,r+j,r+i+8,r+j+8);
      }
      stone.setAttribute('position',new T.Float32BufferAttribute(P,3));
      stone.setIndex(I);stone.computeVertexNormals();
      yield;rockPart(part(g,stone,tint),ROCK.natural,'Palm guest stair return');
    }
    yield;const tufts=[];
    yield;const tuft=(...args)=>tufts.push(args);
    yield;for(let i=0;i<6;i++)tuft(-112,12,6+2*i,1.19,i);
    yield;for(let i=0;i<2;i++){
      yield;const u=-109.45+i*1.06;
      yield;tuft(u,9.02-i*.69,5.4,.82,i,4);
    }
    yield;for(let i=0;i<2;i++)tuft(-108.92,12,-8.44-i*1.7,.87,3*i);
    // Leave the scripted guest route along z=0 clear through the garden.
    yield;for(let i=0;i<14;i++){
      yield;const t=(i+.5)/14,[u,z]=guestEdge(t,1);
      yield;tuft(u,12,z+1.25,1.05+.28*Math.cos(i),i);
      yield;if(i%2===0)tuft(u+.24,12,z+2.38,1.3,i+2);
    }
    yield;for(let i=0;i<12;i++){
      yield;const a=i*Math.PI/6,u=-120+2.45*Math.cos(a),z=-4.52+1.68*Math.sin(a);
      yield;tuft(u,12.32,z,1.14,i);
    }
    yield;palmPlanter(g,-120,-4.52);
    yield;for(let i=0;i<9;i++)tuft(-112-i*1.86,12,-11.8,1.55,i);
    yield;for(let i=0;i<3;i++)tuft(-87+i*1.53,8,-6,1.4,i*3);
    yield;dressPalmPots=yield* palmGardenBuild(live,tufts,{ordinaryPrefix:()=>waveFollow.value===true,nursery,relief:d.hillside.nookRelief,fallback:palmFallback,shopLiner,piersGroup:palmPiers,piers:[-1,1].map(side=>{
      const end=side*(palmBeam.length/2-.4);
      return [palmBeam.x+end*Math.sin(palmYaw),palmBeam.z+end*Math.cos(palmYaw)];
    }),jamb:[[[-46.85,-4.55],[-46.12,-5.9],14.6],[[-46.12,-5.9],[-45.35,-8.6],17.1]]});
  }
  // The switch raises a single leaf between fixed channels. The two hoist
  // lines pay out from the header to the moving crosshead.
  yield;const staffGate=group(live,0,0,0),hoistLines=[],headerY=SF.guard.h;
  yield;{
    yield;const b=SF.gate,x=b.x-O,z=b.z,ink=0x163451,trim=0x45627b;
    yield;const panel=b.thickness,signY=panel*.54,post=headerY+.4-d.heights.plaza;
    yield;const guard=SF.guard;
    yield;for(let i=1;i<12;i++)rod(g,trim,x+(i-6)*b.w/12,guard.base+guard.thickness/2,guard.z,.021,guard.thickness);
    yield;for(let i=0;i<6;i++)box(g,trim,x,guard.base+i*guard.thickness/6,guard.z,b.w,.038,.04);
    yield;for(const side of [-1,1]){
      yield;const u=x+side*(b.w/2+.2);
      yield;box(g,ink,u,d.heights.plaza+post/2,z,.53,post,.58);
      yield;box(g,trim,u,d.heights.plaza+post/2,z+.3,.32,post,.055);
      yield;safetyBand(g,hazard,u,9.3+2*.58,z+.3+.055/2,.32,.58,.24,.56);
      yield;for(const y of [12.6,guard.base,headerY-3,headerY])rod(g,steel,u,y,z+.38,.105,.14).rotation.x=Math.PI/2;
      yield;const cableX=x+side*(b.w/2-.74);
      yield;rod(g,trim,cableX,headerY,z,.37,.78).rotation.z=Math.PI/2;
      yield;hoistLines.push(rod(live,ink,cableX,0,z,.065,1));
      yield;box(staffGate,trim,cableX,panel,z,.44,.53,.38);
    }
    yield;box(g,ink,x,headerY+.35,z,b.w+1.05,.75,.74);
    yield;box(g,trim,x,headerY+.68,z,b.w+1.18,.13,.84);
    yield;rod(g,hazard,x,headerY+.18,z+.45,.47,1.84).rotation.z=Math.PI/2;
    yield;for(const dx of [-1,1])box(g,ink,x+dx,headerY+.18,z+.45,.2,1.1,1.05);
    yield;for(let i=-7;i<=7;i++)rod(staffGate,ink,x+i*.5,panel/2,z,.078,panel);
    yield;for(const y of [.16,1.1,signY,panel-.16])box(staffGate,ink,x,y,z,b.w+.25,.32,.31);
    yield;box(staffGate,ink,x,signY,z,5.4,1.02,.38);
    yield;for(const side of [-1,1]){
      yield;const sign=label(staffGate,'SERVICE & STAFF ONLY ↑',x,signY,z+side*.2,5.18,.85,'#12654e');
      yield;sign.rotation.y=side<0?Math.PI:0;yield;sign.material.side=T.FrontSide;
    }
    yield;bake(staffGate);
  }
  // Recessed utility bay. Keep the cable diagonal and switch approach free.
  yield;{
    yield;const bay=group(g,SF.nook.x-O+90,0,0);
    yield;const teal=0x247676,pipe=0xa8bbbb;
    yield;for(let i=0;i<5;i++){
      yield;box(bay,i%2?teal:0x2b8080,-94.4+2.2*i,11,-17.94,2.19,6,.16);
      yield;box(bay,0x96aa9a,-94.4+2.2*i,8.19,-17.8,2.2,.38,.16);
    }
    yield;for(const side of [-1,1]){
      yield;const x=-90+side*5.44,end=side<0?-6:-7,len=18+end,z=end-len/2;
      yield;for(let i=0;i<5;i++)box(bay,i%2?teal:0x2b8080,x,11,end-(i+.5)*len/5,.16,6,len/5-.018);
      yield;box(bay,0xa49b82,x-side*.08,8.2,z,.15,.4,len);
      yield;for(const y of [12.88,13.24])box(bay,pipe,x-side*.14,y,z-.5,.09,.09,len-1.4);
      yield;for(const dz of [-10.4,-15.4]){
        yield;box(bay,navy,x-side*.18,11.35,dz,.26,1.3,.68);
        yield;rod(bay,0xffc959,x-side*.38,11.35,dz,.25,.94);
        yield;for(const y of [10.92,11.35,11.78])rod(bay,navy,x-side*.38,y,dz,.27,.066);
      }
      // Flushed concrete joints and painted service margins.
      yield;box(bay,hazard,-90+side*4.95,8.033,-12,.14,.024,11.9);
      yield;for(let j=0;j<14;j++)box(bay,hazard,-90+side*4.62,8.034,-6.28-j*.84,.72,.024,.31).rotation.y=side*.65;
    }
    yield;for(let i=0;i<5;i++)for(let j=0;j<6;j++)
      box(bay,[0xb9ac99,0xc6b59f,0xbcb2a3][(i+j*2)%3],-94.4+i*2.2,8.005,-7-2*j,2.18,.032,1.98);
    yield;box(bay,teal,-95.98,11,-5.98,1.03,6,.11);
    // The rock above this jamb is staff-gate-rock.js.
    yield;box(bay,navy,-84.06,11.4,-6.25,.38,6.8,.36);
    yield;for(let j=0;j<3;j++)rod(bay,steel,-84.06,11.6+j*1.4,-6.04,.09,.11).rotation.x=Math.PI/2;
    yield;safetyBand(bay,hazard,-84.06,8.51+2*.56,-6.25+.36/2,.38,.56,.24,.54);
    yield;for(let j=0;j<2;j++){
      yield;const x=-85.1-j*.36,y=13.24-j*.36;
      yield;box(bay,pipe,(-94+x)/2,y,-17.78,94+x,.09,.1);
      yield;box(bay,pipe,x,(y+9)/2,-17.78,.09,y-9,.1);
    }
    yield;for(const x of [-94,-85.8]){
      yield;box(bay,navy,x,11.75,-17.74,.58,1.08,.32);
      yield;rod(bay,0xffc65a,x,11.75,-17.53,.22,.78);
      yield;for(const y of [11.43,11.75,12.07])rod(bay,navy,x,y,-17.53,.24,.06);
    }
    // v0.254: the vent sits on the rock above the roof flashing (was at the roof edge, where it hung below the sheet).
    yield;box(bay,navy,-86.3,17.86,-17.32,2.7,1.62,.88);
    yield;for(let i=0;i<5;i++)box(bay,steel,-86.3,17.36+.25*i,-16.83,2.34,.09,.15);
    yield;const serviceBay=bake(bay);
    if(serviceBay.geometry.attributes.position.count===10404)indexStaticStone(serviceBay,100000,160000);
  }
  // Service nook: the short cable's reel and socket (slide-park.js supply view again), the switch
  // panel with a status lamp, and a SERVICE sign at the mouth.
  yield;const serviceCable=Object.create(d.service,{carrying:{get:()=>d.carrying==='plug'&&d.plugFrom==='staff'?'plug':null},transfer:{get:()=>d.transfer}});
  yield;const serviceView=supplyView(supply,supply,serviceCable,scene,player,{x:SF.reel.x-1.9,z:SF.reel.z+1.2,yaw:.25});
  yield;const nookUpdate=palmNook(g,live,d);
  yield;const breakerTick=breakerBoxes(live,d,shade);
  // v0.252: the freestanding front sign and its two posts are gone; the roofed bay (palm-nook.js) carries the nook.
  // Open sides and twin overhead cables leave the chute visible over the low deck edges.
  yield;const ST=H.station,G=ST.car,gx=ST.startX-O,ex=ST.endX-O,gy=G.h;
  yield;const docks=[[gx,ST.start-3,1],[ex,ST.end+3,-1]];
  // Stay tangent through both trolley wheels at the stops. Turn the
  // dead ends around the horizontal guides behind the moving hangers.
  yield;const slope=(gx-ex)/(ST.end-ST.start);
  yield;for(const side of [-1,1]){
    yield;const dx=side*(G.w/2-.16);
    yield;tube(g,navy,[[gx+dx,gy+5,ST.start],[ex+dx,gy+5,ST.end]],.08);
    yield;for(const [x,z,dir] of docks){
      yield;const line=(u,v)=>[x+dx+dir*u,gy+5,z+dir*v];
      yield;const arc=Array.from({length:7},(_,i)=>{
        const a=-.268+(.268+Math.atan(slope))*i/6;
        return line(.222+.27*Math.cos(a),1.832+.27*Math.sin(a));
      });
      yield;tube(g,navy,[line(0,0),arc[0]],.08);
      yield;tube(g,navy,arc,.08);
      yield;tube(g,navy,[arc[6],line(0,3)],.08);
    }
  }
  yield;const terminals=docks.map(([x,z,dir])=>{
    box(g,amber,x,gy+.02,z,G.w,.04,.3);
    const mount=group(live,x,gy,z);
    if(dir<0)mount.rotation.y=Math.PI;
    for(const side of [-1,1]){
      const dx=side*(G.w/2-.16);
      box(mount,navy,dx,2.43,-.34,.31,4.86,.33);
      box(mount,amber,dx,5,0,.55,.56,.74);
      box(mount,navy,dx,5.5,0,.31,.5,.33);
      box(mount,0x147278,dx,5.81,1.5,.43,.3,3.37);
      box(mount,amber,dx,5.8,3,1.58,.32,.37);
      rod(mount,amber,dx+.222,5,1.832,.31,.32);
    }
    box(mount,navy,0,5.06,0,4.31,.31,.32);
    bake(mount);return mount;
  });
  yield;const seat=ST.seat;
  yield;parkAsset('GondolaWorks',art=>{
    const terminal=art.getObjectByName('Terminal'),feed=art.getObjectByName('Feeder');
    if(!terminal||!feed)return;
    art.traverse(m=>{if(m.isMesh)m.castShadow=true});
    for(const mount of terminals){mount.clear();mount.add(terminal.clone())}
    feed.position.set(seat.x-O,seat.y,seat.z);live.add(feed);
  },'0.1250.0-dev');
  // Identical eight-place gauge to the Hub Lift, with its own power source.
  function supplyDisplay(art,station){
      const cells=breakerGauge(art,[0,-breakerDrop,0]);
      const beacon=art.getObjectByName('Beacon').material;
      const canvas=document.createElement('canvas');canvas.width=512;canvas.height=96;
      const ctx=canvas.getContext('2d'),map=new T.CanvasTexture(canvas);
      map.colorSpace=T.SRGBColorSpace;
      const screen=new T.Mesh(new T.PlaneGeometry(.81,.149),new T.MeshBasicMaterial({map,toneMapped:false}));
      screen.position.set(0,1.923,.345);art.add(screen);
      const strokes=[[0,0,40,0],[0,0,0,32],[40,0,40,32],[0,32,40,32],
        [0,32,0,64],[40,32,40,64],[0,64,40,64],[0,0,20,32],[20,32,40,64],[0,64,20,32],[9,0,9,32],[9,32,9,64]];
      const letters={N:'124578',O:'012456',P:'01234',W:'124589',E:'01346',R:'012348',D:'0256ab'};
      return on=>{
        const text=on?'POWERED':'NO POWER';
        if(art.userData.state===text)return;
        art.userData.state=text;cells(on?4:0);
        beacon.emissive.setHex(on?(station?0x0ccc55:0):0xff1804);
        ctx.fillStyle='#06131c';ctx.fillRect(0,0,512,96);
        ctx.lineWidth=7;ctx.strokeStyle=on?'#69ff91':'#ff6046';
        ctx.shadowColor=ctx.strokeStyle;ctx.shadowBlur=6;
        [...text].forEach((letter,i)=>{
          const x=236+(i-(text.length-1)/2)*61;
          for(const index of letters[letter]||''){
            const [l,t,r,b]=strokes[parseInt(index,16)],dx=(r-l)*.065,dy=(b-t)*.065;
            ctx.beginPath();ctx.moveTo(x+l+dx,16+t+dy);ctx.lineTo(x+r-dx,16+b-dy);ctx.stroke();
          }
        });
        map.needsUpdate=true;
      };
  }
  yield;let gondolaDisplay;
  yield;parkAsset('GondolaSupply',art=>{
    art.position.set(seat.x-O,seat.y+.22,seat.z+3.62);
    art.rotation.y=2.57;
    art.name='Gondola supply';live.add(art);
    pondPanelDepth(art);
    gondolaDisplay=supplyDisplay(art,true);
    gondolaDisplay(d.cell.installed);
  });
  yield;for(const x of [ex-2.25,ex+2.25])rod(g,steel,x,16.5,ST.end+G.d/2+.4,.32,9);
  // The old grove loop has exactly one row before the gondola stop.
  // Point the narrow shoulder away from the belt pier at (-145.8,-4.5).
  yield;const grove=H.grove,treeZ=grove.z-grove.d/2+5;
  yield;palmTree(-146,grove.h,treeZ,'Spire',-3.667,.598,.44,3.2+Math.sin(treeZ-146));
  yield;palmTree(-134,grove.h,treeZ,'Fig',-.92,.582,.51,3.2+Math.sin(treeZ-134));
  yield;const cabin=group(live,gx,gy,0);
  yield;const temporaryDeck=group(cabin);
  yield;box(temporaryDeck,navy,0,-.24,0,G.w,.48,G.d);
  yield;const serviceTower=group(live,lx,L.low,L.z),serviceBackup=group(serviceTower);
  yield;for(const x of [-2.1,2.1])for(const z of [-1.8,1.8])box(serviceBackup,navy,x,7,z,.36,14,.36);
  yield;const landingDoors=L.gates.map(b=>{
    const panel=group(live,lx,0,b.z);
    panel.scale.x=.945;
    if(b.z<L.z)panel.rotation.y=Math.PI;
    box(panel,amber,0,1.1,0,3.75,2.17,.12);
    return panel;
  });
  // Fixed front screen between the lower lintel and the upper fall guard.
  yield;const liftScreen=group(live);
  yield;const liftX=H.lift.x-O,liftZ=H.lift.z+1.98;
  yield;for(let i=-9;i<=9;i++)box(liftScreen,navy,liftX+i*.194,18.25,liftZ,.024,7.34,.022);
  yield;for(let i=-17;i<=17;i++)box(liftScreen,navy,liftX,18.25+i*.21,liftZ,3.94,.025,.026);
  yield;for(const y of [14.62,17.54,19.8])box(liftScreen,navy,liftX,y,liftZ,3.94,.15,.12);
  yield;const sightMeshes=[];
  function fadeThrough(root){
    root.traverse(m=>{
      if(!m.isMesh)return;
      const solid=m.material,veil=solid.clone();
      veil.transparent=true;veil.depthWrite=false;veil.opacity=.16;
      sightMeshes.push({m,solid,veil});
    });
  }
  yield;fadeThrough(bake(liftScreen));
  yield;let pilotMaterial;
  function syncServiceLights(){
    if(!pilotMaterial)return;
    const tint=d.connected?0x13ff8a:0xff1b25;
    pilotMaterial.color.setHex(tint);
    pilotMaterial.emissive.setHex(tint);
  }
  yield;parkAsset('PondFeed',kit=>{
    const lenses=kit.getObjectByName('Pilot');
    if(!lenses?.isMesh)return;
    pilotMaterial=lenses.material;
    pilotMaterial.emissiveIntensity=1.45;
    // Use the existing cage sightline fade for the fixed lintel as the
    // cab passes behind it. The translucent lens shares its live colour.
    fadeThrough(kit);
    for(const {solid,veil} of sightMeshes)if(solid===pilotMaterial){
      veil.color=solid.color;veil.emissive=solid.emissive;
    }
    serviceTower.add(kit);
    // The cableway and its lintel stay solid during the cab sightline fade.
    // Copy only their exact opaque parts into a single local depth batch.
    const feedShade=sceneryShadows(kit),cableway=kit.getObjectByName('Cableway');
    if(cableway){
      kit.updateWorldMatrix(true,true);
      const local=kit.matrixWorld.clone().invert(),matrix=new T.Matrix4();
      for(const name of ['Cableway_1','Cableway_7']){
        const mesh=cableway.getObjectByName(name);
        const solid=sightMeshes.find(row=>row.m===mesh)?.solid;
        if(mesh?.isMesh&&solid&&!solid.transparent&&!solid.alphaTest&&!mesh.castShadow)
          feedShade.mesh(mesh.geometry,matrix.multiplyMatrices(local,mesh.matrixWorld),'Pond lift feed');
      }
      pondFeedDepth(feedShade,cableway);
      feedShade.build();
    }
    syncServiceLights();
  },'pond-feed-guides-1');
  function updateService(free=true,camera){
    syncServiceLights();
    // Keep mesh and gate outlines while the riding camera would cover Joelbot.
    const through=!free&&Math.abs(player.x-L.x)<1.92&&Math.abs(player.z-L.z)<2&&
      Math.abs(player.y-L.h)<2.7&&camera.position.z>L.z+1.68;
    for(const {m,solid,veil} of sightMeshes)m.material=through?veil:solid;
    for(let i=0;i<2;i++){
      const panel=landingDoors[i],gate=L.gates[i];
      panel.position.y=gate.base;
    }
  }
  yield;parkAsset('PondService',asset=>{
    const node=n=>asset.getObjectByName(n);
    const parts=['Tower','LandingGate','Cage','Carrier','Trolley'].map(node);
    if(!parts.every(Boolean))return;
    const [frame,gate,basket,carrier,truck]=parts;
    // Pick the solid rails, decks and frames before cloning the landing
    // gates. The same meshes then follow the original cab/gate transforms.
    for(const [part,names] of [
      [frame,['Tower_1']],[gate,['LandingGate_3']],
      [basket,['Cage_3','Cage_5']],[carrier,['Carrier_1','Carrier_3']]
    ])for(const name of names){
      const mesh=part.getObjectByName(name);
      if(mesh?.isMesh&&!mesh.material.transparent&&!mesh.material.alphaTest)
        mesh.castShadow=mesh.receiveShadow=true;
    }
    serviceBackup.removeFromParent();temporaryDeck.removeFromParent();serviceFoot.removeFromParent();
    pondDrive(frame,finishAsset);
    const guides=frame.getObjectByName('Tower_1');
    if(baked&&guides?.castShadow)guides.userData.fixedSun=true;
    serviceTower.add(frame);car.add(basket);cabin.add(carrier);
    for(const panel of landingDoors){panel.clear();panel.add(gate.clone());if(panel===landingDoors[0])fadeThrough(panel)}
    const guard=gate.clone();guard.position.set(0,10,1.81);serviceTower.add(guard);fadeThrough(guard);
    for(const sign of [-1,1]){
      const shoe=truck.clone();shoe.position.x=sign*(G.w/2-.16);
      shoe.rotation.y=Math.atan2(ex-gx,ST.end-ST.start);cabin.add(shoe);
    }
    updateService();
  },'0.1250.0-dev');
  // v0.58 Canopy Court: hub lift, bridge over the plaza, tower stairs, shade decks, timber bridges,
  // rock landforms over shallow water, the creek and basin, and Pump 2.
  yield;const CN=d.canopy,timber=0xb48a5a,post=0x6e5134,shadeCloth=0x2fb79c,shallow=new T.MeshPhongMaterial({color:0x5fd6e0,transparent:true,opacity:.55,shininess:80,depthWrite:false});
  yield;const {tickHub,liftPad}=(()=>{
    const hub=CN.lift,hubCase=group(live,hub.x-O,hub.low,hub.z);
    hubCase.rotation.y=hub.yaw;
    const liftPad=group(hubCase); // removable maker plate mount
    const carBody=group(hubCase),doors=[group(hubCase),group(hubCase),group(hubCase),group(hubCase)];
    const backup=group(hubCase),simple=group(carBody),leaves=doors.map(e=>group(e));
    box(simple,0x056779,0,-.16,0,4.75,.32,3.6);
    for(const side of [-1,1])box(backup,0x056779,side*2.55,8,0,.55,16,4.2);
    box(backup,navy,0,8,-1.87,5.4,16,.3);
    box(backup,amber,0,16.16,0,5.92,.45,4.67);
    box(backup,0x056779,0,7.8,2,5.2,8.3,.2);
    for(const [i,m] of leaves.entries())box(m,steel,(i%2?1:-1)*.69,i<2?1.7:13.7,2,1.38,3.4,.11);
    let lamp;
    parkAsset('HubLift',art=>{
      const parts=['ShaftSkin','ShaftPane','ShaftLight','ShaftGlow','ShaftText','CabSkin','CabLight','BaseLSkin','BaseRSkin','TopLSkin','TopRSkin','BaseLPane','BaseRPane','TopLPane','TopRPane'];
      if(!parts.every(n=>art.getObjectByName(n)?.isMesh))return;
      for(const n of parts){
        const m=art.getObjectByName(n),i=['BaseL','BaseR','TopL','TopR'].findIndex(prefix=>n.startsWith(prefix));
        if(n.endsWith('Pane')){m.material.depthWrite=false;m.material.side=T.FrontSide;m.renderOrder=1}
        m.castShadow=n==='ShaftSkin'||n==='CabSkin';
        if(i>=0)doors[i].add(m);else if(n.startsWith('Cab'))carBody.add(m);
      }
      art.getObjectByName('ShaftText').visible=false; // Keep the enamel arch and working call lamps.
      lamp=art.getObjectByName('ShaftGlow').material;
      for(const node of [backup,simple,...leaves])node.removeFromParent();
      art.name='Hub lift assembly';hubCase.add(art);
    },'0.1444.0-dev');
    // Passive repeater on the curved Filter Works wall, never a second switch.
    let supply;
    parkAsset('HubSupply',art=>{
      const a=55*Math.PI/180;
      art.position.set(46.82*Math.cos(a),8,8+46.82*Math.sin(a));
      art.rotation.y=-Math.PI/2-a;art.scale.setScalar(1.55);
      art.name='Hub supply';live.add(art);
      supply=supplyDisplay(art,false);
      supply(d.works.online);
    },'low-run-1');
    const tickHub=()=>{
      const on=d.works.online;
      supply?.(on);
      carBody.position.y=hub.h-hub.low;
      for(let i=0;i<4;i++)doors[i].position.x=hub.h===(i<2?hub.low:hub.high)?(i%2?1:-1)*1.39*hub.door:0;
      if(lamp){lamp.color.setHex(on?0x3aff76:0xff4d21);lamp.emissive.copy(lamp.color)}
    };
    return {tickHub,liftPad};
  })();
  // Only the registered canopy shortcut deck/approach over the Wave Pool, not the
  // Japanese timber crossings or the stone/water below. Retain exact paving and collision.
  yield;const waterfallBridgeFallback=group(live),bridgeTieIn=3;
  yield;waterfallBridgeFallback.name='Wave Pool waterfall bridge procedural fallback';
  yield;const railFallback=group(live);
  yield;railFallback.name='Wave Pool rail fallback';
  // Terrace and market: the floor follows the same radial steps as the walking surface.
  yield;yield* (function*(){{
    yield;const TR=CN.terrace,cx=TR.cx,cz=TR.cz,deg=Math.PI/180;
    yield;const arc=(r,a0,a1,n)=>Array.from({length:n+1},(_,i)=>{const a=(a0+(a1-a0)*i/(n||1))*deg;return [cx+r*Math.cos(a),cz+r*Math.sin(a)]});
    yield;const sectorMesh=(r0,r1,a0,a1,y0,y1,color,hole,target=g)=>{
      const shape=new T.Shape(),pts=[...arc(r1,a0,a1,48),...arc(r0,a1,a0,48)];
      shape.moveTo(pts[0][0],-pts[0][1]);for(const [x,z] of pts.slice(1))shape.lineTo(x,-z);shape.closePath();
      if(hole){const h=new T.Path(),[x0,z0,x1,z1]=hole;h.moveTo(x0,-z0);h.lineTo(x1,-z0);h.lineTo(x1,-z1);h.lineTo(x0,-z1);h.closePath();shape.holes.push(h)}
      const m=part(target,new T.ExtrudeGeometry(shape,{depth:y1-y0,bevelEnabled:false,curveSegments:1}),color,0,y0,0);m.rotation.x=-Math.PI/2;return m;
    };
    // Close the daylight below the fan stairs. Follow the outside of the
    // circular paving from the cut-back buttress into the wave recess.
    // The layered sandstone now hides this core; no projecting fake courses.
    yield;sectorMesh(49.55,51.7,-46.4,-34.45,1.9,19.16,0x976e54);
    // Solid return behind the terrace end wall, above the service corridor.
    yield;sectorMesh(54.4,62,8.95,TR.marketStart+.25,19.85,28.15,0xa87957);
    // One continuous paved slab. The cutout is now wholly enclosed.
    yield;const LD=CN.landing,shape=new T.Shape();
    yield;const outline=[...arc(TR.r1,TR.a0,TR.marketStart,64),...arc(TR.marketRadius,TR.marketStart,TR.backStart,24),
      ...arc(TR.backRadius,TR.backStart,TR.a1,48),...LD.lip.slice().reverse(),...arc(TR.r0,46,TR.a0,160).slice(1)];
    yield;for(const [i,[x,z]] of outline.entries())i?shape.lineTo(x,-z):shape.moveTo(x,-z);
    yield;shape.closePath();
    yield;const hole=new T.Path();
    yield;for(const [i,[x,z]] of LD.hole.entries())i?hole.lineTo(x,-z):hole.moveTo(x,-z);
    yield;hole.closePath();yield;shape.holes.push(hole);
    yield;const slab=part(g,new T.ExtrudeGeometry(shape,{depth:1.03,bevelEnabled:false,curveSegments:1}),0xf2c794,0,19,0);yield;slab.rotation.x=-Math.PI/2;
    yield;highStone.cap(slab,0xecbb89);
    yield;for(const y of [20.55,21.2])tube(railFallback,amber,LD.rail.map(([x,z])=>[x,y,z]),.07);
    yield;for(let i=0;i<LD.rail.length;i+=4){yield;const [x,z]=LD.rail[i];yield;rod(railFallback,amber,x,20.6,z,.058,1.2)}
    yield;const rim=LD.lip.map(([x,z])=>[x,18.84,z]);
    yield;tube(g,amber,rim,.17);
    yield;sectorMesh(TR.r0,TR.r0+.35,TR.a0,bridgeTieIn,18.6,19,amber,undefined,waterfallBridgeFallback);
    yield;sectorMesh(TR.r0,TR.r0+.35,bridgeTieIn,46,18.6,19,amber);
    yield;for(const wall of CN.wallsAbove){
      // The two radial returns stand behind laid stone, inside the same collider.
      const turn=wall.a1-wall.a0<1.5?.38:0;
      yield;sectorMesh(wall.r0+turn,wall.r1,wall.a0+(wall.r0===52?turn:0),wall.a1-turn,wall.base,wall.h,wall===CN.endCap?0xb78257:0xc78f60);
    }
    yield;terraceRock(live,TR);
    // Glazed wave tile flush with the short end facing the lift.
    yield;const tile=group(g,48*Math.cos(68*deg),24.2,8+48*Math.sin(68*deg));
    yield;tile.rotation.y=-Math.PI/2-68*deg;
    yield;box(tile,0xeda848,0,0,.12,2.55,5.5,.14);
    yield;box(tile,0x016586,0,0,.21,2.32,5.26,.06);
    yield;part(tile,new T.CircleGeometry(.67,20),0xffce54,.28,.79,.26);
    yield;for(let j=0;j<4;j++){
      yield;const pts=Array.from({length:13},(_,i)=>[(i-6)*.18,.06-j*.52+.18*Math.sin(i*.52+j*.5),.28]);
      yield;tube(tile,j%2?0x47dad1:0xfff3d0,pts,.076);
    }
    yield;const waveTile=bake(tile);yield;waveTile.castShadow=false;
    yield;if(waveTile.geometry.attributes.position.count===15732)indexStaticStone(waveTile);
    yield;const span=CN.span;
    yield;for(let a=span.start;a<span.end-.03;a+=1.8){
      yield;const b=Math.min(span.end,a+1.8);
      yield;const [lo]=arc(TR.r0+.05,a,a,0),[hi]=arc(TR.r1-.04,a,a,0);
      yield;const [lo1]=arc(TR.r0+.05,b,b,0),[hi1]=arc(TR.r1-.04,b,b,0);
      yield;shade.slab([lo,hi,hi1,lo1],19.87,'Wave Pool bridge deck');
      yield;for(const r of [TR.r0+.12,TR.r1-.12]){
        // The fitted terrace owns both guard runs from the 3 degree joint.
        // Keep the waterfall segment, deck and crossbeam proxies intact.
        if(baked&&a>=bridgeTieIn)continue;
        yield;const end=baked?Math.min(b,bridgeTieIn):b;
        yield;const [u,z]=arc(r,a,a,0)[0],[v,w]=arc(r,end,end,0)[0];
        yield;shade.rod([u,21.09,z],[v,21.09,w],.069,'Wave Pool bridge rails',4);
      }
      yield;const mid=(a+b)/2;
      yield;const [[x,z]]=arc(TR.r0+.22,mid,mid,0),[[u,v]]=arc(TR.r1-.18,mid,mid,0);
      yield;shade.rod([x,18.72,z],[u,18.72,v],.16,'Wave Pool bridge beams',4);
    }
    yield;for(const [a0,a1,target,count] of [[span.start,bridgeTieIn,waterfallBridgeFallback,12],[bridgeTieIn,span.end,g,5]]){
      yield;const rail=arc(TR.r1-.12,a0,a1,count);
      yield;sectorMesh(TR.r1-.35,TR.r1,a0,a1,18.6,19,amber,undefined,target);
      yield;const bars=a0===bridgeTieIn?railFallback:target;
      yield;for(const y of [20.55,21.2])tube(bars,amber,rail.map(([x,z])=>[x,y,z]),.07);
      yield;for(const [x,z] of rail)rod(bars,amber,x,20.6,z,.06,1.2);
    }
    yield;const fit=group(g),liftArc=[55,66];
    yield;for(let a=TR.a0+1;a<46;a+=2.4){yield;const [[x,z]]=arc(TR.r0+.12,a,a,0);yield;rod(a<=bridgeTieIn?waterfallBridgeFallback:railFallback,amber,x,20.6,z,.05,1.2)}
    yield;for(let a=TR.a0+2;a<TR.a1-1;a+=5.5){
      yield;if(a>liftArc[0]-2&&a<liftArc[1])continue;
      yield;const r=a*deg,c=Math.cos(r),n=Math.sin(r);
      yield;if(a>=span.start&&a<=span.end){
        // Full-width crossbeams replace the wall brackets over the open water.
        yield;const mid=(TR.r0+TR.r1)/2;
        yield;box(a<=bridgeTieIn?waterfallBridgeFallback:fit,0xbfb39b,cx+mid*c,18.68,cz+mid*n,TR.r1-TR.r0,.68,.4).rotation.y=-r;
        yield;continue;
      }
      yield;marketCorbel(fit,cx,cz,r);
    }
    // Thin concentric tile courses keep the main promenade distinct from
    // the deeper market. No raised lip or obstruction at the lift.
    yield;for(const [r0,r1,start,end,c] of [[45.15,45.53,14,47,0xc77c50],[50,50.45,14,65,0xda8a54],
        [50.51,50.69,14,65,0xffe6ad],[58.95,59.1,15,65,0xd49766],[62.3,62.9,30,65,0xc87e57]])
      sectorMesh(r0,r1,start,end,20.028,20.047,c);
    yield;for(let a=15.5;a<65;a+=2.5){
      yield;const n=a*deg;
      yield;box(fit,0xe3aa78,cx+54.85*Math.cos(n),20.035,cz+54.85*Math.sin(n),8.2,.012,.052).rotation.y=-n;
    }
    // Sunburst mosaic at the fork. Leave the centre completely walkable.
    yield;const sun=group(g,cx+55*Math.cos(.805),20.05,cz+55*Math.sin(.805));
    yield;for(const [i,r,col] of [[0,3.92,0xc76a43],[1,3.69,0xffefc2],[2,3.49,0x1d9291],[3,1.52,0xffbf38]])
      part(sun,new T.CylinderGeometry(r,r,.012,48),col,0,i*.009,0);
    yield;for(let k=0;k<16;k++){
      yield;const yaw=k*Math.PI/8;
      yield;const m=part(sun,new T.ConeGeometry(.43,k%2?1.03:1.53,3),k%2?white:0xffbf38,0,.031,0);
      yield;m.rotation.set(Math.PI/2,yaw,0,'YXZ');
      yield;m.scale.z=.014;yield;m.translateY(k%2?2.26:2.51);
    }
    yield;bake(sun);
    yield;const overhang=bake(fit,'Market overhang',terraceFinish());
    yield;indexRigidModel(overhang.geometry,5412);
    yield;tube(waterfallBridgeFallback,amber,arc(TR.r0+.12,TR.a0+.3,bridgeTieIn,24).map(([x,z])=>[x,21.2,z]),.07);
    yield;tube(railFallback,amber,arc(TR.r0+.12,bridgeTieIn,46,46).map(([x,z])=>[x,21.2,z]),.07);
  }})();
  // Timber garden screens on the exposed sections of the market back wall.
  // Follow the two wall radii so the lower trim stays flush behind the seats.
  yield;const screen=group(g,0,20,0);
  yield;const marketRunners=marketFlowers();
  yield;for(const [radius,start,end,n] of [[64,15.2,28.8,17],[71,29.9,31.8,3],[71,43.4,48.8,8],[71,60.4,65.8,8]]){
    yield;const step=(end-start)*Math.PI/180/n,w=radius*step;
    yield;for(let i=0;i<n;i++){
      yield;const a=start*Math.PI/180+(i+.5)*step,c=Math.cos(a),s=Math.sin(a);
      yield;const slat=(col,h,r,width,height,d)=>{
        box(screen,col,c*r,h,8+s*r,width,height,d).rotation.y=Math.PI/2-a;
      };
      yield;slat([0xa7582b,0xb36331,0xc5743b,0xad6031][i%4],3.9,radius-.056,w-.045,7.8,.078);
      yield;for(const h of [.28,1.04,6.66,7.61])slat(h<1?0x6c3727:0xf3ab55,h,radius-.13,w+.012,.18,.12);
      yield;if(i%4===0)slat(0x743921,3.91,radius-.16,.135,7.78,.12);
      yield;marketRunners.panel(radius,a,i,n);
    }
  }
  // Keep the 190 timber pieces indexed, then add the folded screen
  // foliage to that same draw before assigning the oak mask.
  yield;const marketScreen=bakeRigid(screen,6840);marketScreen.castShadow=false;
  yield;const planting=marketRunners.geometry(false);
  yield;marketScreen.geometry=mergeGeometries([marketScreen.geometry,marketScreen.geometry.index?planting:planting.toNonIndexed()]);
  yield;timberFinish(marketScreen,'screen');
  yield;for(const site of CN.market||[])marketFront(g,site,nursery);
  yield;terraceBloom(g,d);
  // Bridge decks and rails, drawn along each strip's own slope.
  function stripView(b,deckColor,railColor){
    const [ax,az]=b.a,[bx,bz]=b.b,len=b.L,yaw=Math.atan2(bx-ax,bz-az),tilt=Math.atan2(b.h0-b.h1,len);
    const grp=group(g,(ax+bx)/2,(b.h0+b.h1)/2,(az+bz)/2);grp.rotation.y=yaw;
    box(grp,deckColor,0,-.3,0,b.half*2,.6,Math.hypot(len,b.h0-b.h1)).rotation.x=tilt;
    for(const side of [-1,1]){const r=box(grp,railColor,side*(b.half+.12),1.2,0,.14,.14,len);r.rotation.x=tilt;
      for(let u=-len/2+1;u<len/2;u+=3)rod(grp,railColor,side*(b.half+.12),.6-u*Math.tan(tilt)*-1*0+(-(u)*(b.h0-b.h1)/len),u,.06,1.2)}
    return grp;
  }
  yield;{
    yield;const [landing,ramp]=CN.bridges,shape=new T.Shape();
    yield;(landing.renderOutline||landing.outline).forEach(([x,z],i)=>i?shape.lineTo(x,-z):shape.moveTo(x,-z));
    yield;shape.closePath();
    yield;const slab=part(g,new T.ExtrudeGeometry(shape,{depth:1.03,bevelEnabled:false}),0xe6dcc6,0,19,0);
    yield;slab.rotation.x=-Math.PI/2;
    yield;shade.slab(landing.renderOutline||landing.outline,19.85,'Upper Canopy terrace junction');
    yield;highStone.cap(slab,0xecbb89);
    yield;highStone.draw(g);
    yield;for(const [[x,z],[x1,z1]] of landing.guards){
      yield;const dx=x1-x,dz=z1-z,len=Math.hypot(dx,dz),n=Math.ceil(len/2.1);
      yield;for(const [y,h] of [[18.85,.34],[21.2,.14]]){
        yield;box(waterfallBridgeFallback,amber,x+dx/2,y,z+dz/2,.15,h,len).rotation.y=Math.atan2(dx,dz);
      }
      yield;for(let i=0;i<=n;i++)rod(waterfallBridgeFallback,amber,x+dx*i/n,20.6,z+dz*i/n,.065,1.2);
    }
    yield;if(ramp)stripView(ramp,0xe6dcc6,amber);
    yield;const bridgeBake=bake(waterfallBridgeFallback);
    yield;parkAsset('WavePoolWaterfallBridge',bridge=>{
      let count=0;
      bridge.traverse(part=>{if(part.isMesh){count++;part.receiveShadow=true;part.castShadow=false}});
      if(count!==6)return;  // Do not hide the fallback on a partial load.
      waveGuards(bridge);
      live.add(bridge);registerWaveSouvenirBridge(bridge);
      retireBakedFallback(waterfallBridgeFallback,bridgeBake);
    },'blend-bridge-01');
  }
  // v0.86 Canopy Court rebuild: one grounded landform keyed to the hub fall lip (y 20). Terrain mesh from the
  // same height grid the game collides with, lazy-river water, fenced side spillway and rock flume to the fall,
  // arched footbridges and low boardwalks on posts, entry deck, island landing, planting, choked culvert.
  // Only the coping pass samples this mask. Keep the contour and its
  // spacing intact, skipping the two block centres behind the screen.
  yield;{
    const {intake:I,z:hz}=CN.hydro,c=Math.cos(I.yaw),s=Math.sin(I.yaw);
    const geom={...CN.geom,channelAt(x,z){
      const dx=x-I.x,dz=z-hz;
      if(Math.abs(dx*c-dz*s)<1.1&&Math.abs(dx*s+dz*c+.5)<.45)return 0;
      return CN.geom.channelAt(x,z);
    }};
    canopyBrick(live,{...CN,geom});
  }
  yield;const dryReach=yield* dryCanopy(live,CN,d.pools.wave.waterfall,d.wave.surface,d.recess.rim,d.pools.wave);
  yield;const GM=CN.geom,LVv=GM.levels,gAt=GM.groundAt;
  yield;const cv0=new T.Color(),cBed=new T.Color(0x8a7a55),cWet=new T.Color(0x6b6f4e),cGrass=new T.Color(0x4f8a33),cLush=new T.Color(0x356f2a),cCut=new T.Color(0x77756c),cWalk=new T.Color(0xcdb88a);
  // v0.87: route lines (A/B/C and the plaza link) are drawn into the ground as paths; they are real floor (the landform).
  yield;const boardwalks=canopyBoardwalks(live,CN);
  // The one-metre terrain triangles can poke through a skew cut
  // even when their vertices sit outside the board. Recess only the
  // underlying render grid cells at the new seams.
  yield;const recess=new Map(),lagoonEdging=plazaEdging(GM);
  yield;const refit=[...CN.walks.routes.filter(r=>r.id==='02'||r.id==='03'||r.id==='04'),CN.walks.spur];
  yield;for(const {bays} of [...CN.walks.links,...refit])for(const {corners,height} of bays){
    for(let i=0;i<corners.length;i++){
      const [x,z]=corners[i],[u,v]=corners[(i+1)%corners.length];
      const n=Math.ceil(Math.hypot(x-u,z-v)*4);
      for(let j=0;j<n;j++){
        const a=Math.floor(x+(u-x)*j/n),b=Math.floor(z+(v-z)*j/n);
        for(const k of [512*a+b,512*a+b+1,512*a+b+512,512*a+b+513])
          recess.set(k,Math.min(height,recess.get(k)??Infinity));
      }
    }
  }
  yield;const routeSegs=[...Object.values({...CN.routes,B:CN.plantingB,C:CN.plantingC}),CN.approach].flatMap(r=>r.slice(1).map((b,i)=>[r[i],b]));
  // A spur on the existing north lawn, ending short of the sloping channel shelf.
  yield;const lookout=(x,z)=>z>=-124&&z<=-115&&Math.abs(x-154)<1.5||Math.hypot(x-154,z+115.5)<2.2;
  // Skip segments whose conservative rectangle bound cannot meet the
  // requested radius. Surviving segments retain the original arithmetic.
  yield;const routeTester=segs=>{
    const aabb=segs.map(([a,b])=>({a,b,minX:Math.min(a[0],b[0]),maxX:Math.max(a[0],b[0]),minZ:Math.min(a[1],b[1]),maxZ:Math.max(a[1],b[1])}));
    return (x,z,w)=>aabb.some(({a,b,minX,maxX,minZ,maxZ})=>{
      if(Math.max(minX-x,x-maxX,minZ-z,z-maxZ,0)>w+1e-9)return false;
      const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz)));
      return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t)<w;
    });
  };
  yield;const nearRoute=routeTester(routeSegs);
  yield;const dec=group(g),waveFollow={value:false};
  let deckGuardGeometry,deckGuardMaterial;
  yield;const westGrove=canopyGrove(live,dec,shade),under=canopyUnderstory(live);yield;CN.understory=under;
  yield;const LD=CN.landing2,approachSegs=CN.approach.slice(1).map((b,i)=>[CN.approach[i],b]);
  yield;const nearApproach=routeTester(approachSegs);
  yield;const paleC=new T.Color(0xe6dcc6);
  yield;let waveTerrain=null,inlet;
  // Feather the ochre and olive river shoulders into the lawn before painting the paths.
  yield;const silt=new T.Color(0x846c53),loam=new T.Color(0xb7966d),moss=new T.Color(0x859648);
  yield;yield* (function*(){{
    // Terrain: 1-unit mesh over the plateau, vertex-coloured by zone (bed, wet shelf, lawn, knoll, spillway cut).
    yield;const PG=GM.plateau,P={x0:Math.floor(PG.x0),x1:Math.ceil(PG.x1),z0:Math.floor(PG.z0),z1:Math.ceil(PG.z1),poly:PG.poly},nx=P.x1-P.x0+1,nz=P.z1-P.z0+1,pos=[],col=[],idx=[],id=new Int32Array(nx*nz).fill(-1);
    // Walk 01 and the first orchard bay share a skew end cut. Only the
    // four long edges shade the turf. Fade out at the far ends and where
    // the ground falls away from the boards towards the river.
    yield;const west=CN.walks.routes.find(r=>r.id==='01').bays.at(-1),turn=CN.walks.links.find(r=>r.id==='orchard').bays[0];
    yield;const edges=[west,turn].flatMap(({corners:[a,b,c,d]})=>[[a,d],[b,c]])
      .map(([[x,z],[u,v]])=>new T.Line3(new T.Vector3(x,0,z),new T.Vector3(u,0,v)));
    yield;const verge=new T.Box3().setFromPoints(edges.flatMap(e=>[e.start,e.end]));
    yield;const sample=new T.Vector3(),nearest=new T.Vector3(),smooth=T.MathUtils.smoothstep;
    yield;for(let j=0;j<nz;j++){yield;for(let i=0;i<nx;i++){
      const x=P.x0+i,z=P.z0+j,ch=GM.channelAt(x,z);let h=gAt(x,z);
      // v0.93: under the treads and the slab's stair edge the mesh is dropped out of sight (the treads carry the look).
      const sS=x>34.5&&x<51&&z>-29&&z<-19.3?LD.stairS(x,z):9,tuck=sS>=-.7&&sS<5.3;  // under the treads and the slab's stair edge
      if(tuck)h=Math.min(h,19.85);
      // Recess only the turf under the flared west apron and first plank.
      // Keep the bank at the edges, including its real walkable grade.
      if(x>=56&&x<=58&&z>=-34&&z<=-28){
        const span=CN.spans.west.segs[0];
        if(Math.abs(span.across(x,z))<2.8)h=Math.min(h,span.profile(0)-.045);
      }
      // Recess the grass mesh under the scribed edges, never the river bed.
      if(!ch){
        const y=recess.get(x*512+z)??CN.walks.at(x,z);
        if(y!=null)h=Math.min(h,y-.07);
        if(CN.pier.contains(O+x,z))h=Math.min(h,CN.pier.h-.15);
        if(lagoonEdging.under(x,z))h=Math.min(h,LVv.deck-.2);
      }
      if(ch>=8&&h<LVv.ground-.12)cv0.copy(silt).lerp(loam,Math.max(0,(h-LVv.bed)/(LVv.ground-LVv.bed))*.49);
      else if(ch===4)cv0.copy(cCut);
      else if(h<LVv.bed+.2)cv0.copy(cBed);
      else if(h<LVv.ground-.15)cv0.copy(cBed).lerp(cWet,Math.min(1,(h-LVv.bed)/1.4)).lerp(cGrass,Math.max(0,(h-LVv.water)/(LVv.ground-LVv.water)));
      else cv0.copy(cGrass).lerp(cLush,Math.min(1,(h-LVv.ground)/2.4));
      if(x>124&&x<196&&z< -77&&h>LVv.bed+.2){
        const band=Math.min(1,(x-124)/11,(196-x)/9,(-77-z)/14,(-z-.35*(x-155)-83)/7);
        const fleck=.5+.24*Math.sin(.43*x+.36*z)+.22*Math.cos(.24*x-.61*z);
        const mineral=h<LVv.water?silt:moss;
        cv0.lerp(mineral,Math.max(0,band)*(.19+.34*fleck));
      }
      // The old sand track stops at the upper terrace. Walk 01 and the orchard turn sit on turf.
      if(!ch&&h>=19.99&&nearRoute(x,z,1.4)&&!(x>43&&x<58.5&&z>-46&&z<-19)){
        if(nearApproach(x,z,1.4))cv0.copy(paleC);
        else if((x<58&&z>=-68)||z>-38)cv0.copy(cWalk);
      }
      // Keep the pale paving under the plaza slab, stair apron and bridge foot.
      const inLand=LD.inPlaza(x,z)&&LD.edge(x,z)>=.9;
      if(inLand)cv0.copy(paleC);
      // No path-colour stencil below the raised decks. Retain grass
      // and a softer moss shadow under timber, even at oblique edges.
      if(!ch&&!inLand){
        const covered=boardwalks.covers(x,z);
        if(covered)cv0.multiplyScalar(.91);
        if(z>verge.min.z&&z<verge.max.z&&x>verge.min.x-1.2&&x<verge.max.x+1.2){
          sample.set(x,0,z);
          let gap=Infinity;
          for(const edge of edges)gap=Math.min(gap,sample.distanceTo(edge.closestPointToPoint(sample,true,nearest)));
          const fade=smooth(Math.min(verge.max.z-z,z-verge.min.z),0,4)*(1-smooth(west.height-h,.24,.85));
          const contact=fade*(1-smooth(covered?-gap:gap,-.6,1.2));
          cv0.lerp(cWet,.32*contact).multiplyScalar(1-.42*contact);
        }
      }
      const n=(inLand?.006:.012)*Math.sin(x*1.7+z*.9)*Math.cos(z*1.3-x*.4);cv0.offsetHSL(0,0,n);
      id[j*nx+i]=pos.length/3;pos.push(x,h,z);col.push(cv0.r,cv0.g,cv0.b);
    }}
    // Split the existing outlet-bank faces at the two colour stops on each
    // verge. Interpolate heights on the original planes, never resample terrain.
    yield;const [foot,bridge]=CN.routes.plaza;
    yield;const dx=bridge[0]-foot[0],dz=bridge[1]-foot[1],length=Math.hypot(dx,dz);
    yield;const cuts=new Map(),samples=new Set(),original=new T.Color();
    yield;const lateral=i=>((pos[3*i]-foot[0])*dz-(pos[3*i+2]-foot[1])*dx)/length;
    function sampleBank(face){
      for(const stop of [-1.6,-1.2,1.2,1.6]){
        const low=[],high=[];
        face.forEach((a,j)=>{
          const b=face[(j+1)%face.length],u=lateral(a)-stop,v=lateral(b)-stop;
          if(u<=0)low.push(a);
          if(u>=0)high.push(a);
          if(u*v>=0)return;
          const key=[Math.min(a,b),Math.max(a,b),stop].join(':');
          if(!cuts.has(key)){
            cuts.set(key,pos.length/3);
            const t=u/(u-v);
            for(let k=0;k<3;k++){
              pos.push(T.MathUtils.lerp(pos[3*a+k],pos[3*b+k],t));
              col.push(T.MathUtils.lerp(col[3*a+k],col[3*b+k],t));
            }
          }
          low.push(cuts.get(key));high.push(cuts.get(key));
        });
        for(let j=2;j<low.length;j++)idx.push(low[0],low[j-1],low[j]);
        face=high;
        if(face.length<3)return;
      }
      for(let j=2;j<face.length;j++)idx.push(face[0],face[j-1],face[j]);
    }
    // Each grid vertex belongs to up to four adjacent cells. Test the
    // exact same polygon once per vertex instead of once per cell corner.
    yield;const plateauMask=new Uint8Array(nx*nz),waveQuads=new Uint8Array((nx-1)*(nz-1));
    for(let j=0;j<nz;j++){yield;for(let i=0;i<nx;i++)plateauMask[j*nx+i]=Number(GM.onPlateau(P.x0+i,P.z0+j));}
    yield;const inside=(i,j)=>plateauMask[j*nx+i];
    yield;for(let j=0;j<nz-1;j++){yield;for(let i=0;i<nx-1;i++){
      if(inside(i,j)+inside(i+1,j)+inside(i,j+1)+inside(i+1,j+1)<3)continue;
      const a=id[j*nx+i],b=id[j*nx+i+1],c=id[(j+1)*nx+i],e=id[(j+1)*nx+i+1];
      const x=P.x0+i+.5-foot[0],z=P.z0+j+.5-foot[1];
      const along=(x*dx+z*dz)/length,cross=Math.abs(x*dz-z*dx)/length;
      if(along>0&&along<length+.5&&Math.abs(cross-1.4)<1.12){
        samples.add(a).add(b).add(c).add(e);
        sampleBank([a,c,b]);sampleBank([b,c,e]);
      }else{idx.push(a,c,b,b,c,e);waveQuads[j*(nx-1)+i]=1}
    }}
    yield;for(const i of cuts.values())samples.add(i);
    yield;for(const i of samples){
      yield;const x=pos[i*3],h=pos[i*3+1],z=pos[i*3+2];
      yield;if(h<LVv.ground-.15||GM.channelAt(x,z))continue;
      yield;const u=((x-foot[0])*dx+(z-foot[1])*dz)/length;
      yield;const v=Math.abs(lateral(i));
      yield;const blend=T.MathUtils.clamp(Math.min(u,length+.28-u),0,1);
      yield;const sand=T.MathUtils.clamp((1.6-v)/.4,0,1);
      yield;cv0.copy(cGrass).lerp(cLush,Math.min(1,(h-LVv.ground)/2.4)).lerp(cWalk,sand);
      yield;cv0.offsetHSL(0,0,.04*Math.sin(x*1.7+z*.9)*Math.cos(z*1.3-x*.4));
      yield;cv0.lerp(original.fromArray(col,i*3),1-blend).toArray(col,i*3);
    }
    // The grid stops at the last complete triangles along the curved spill.
    // Back the exposed slivers below the water with the same apron finish.
    yield;const wall=d.pools.wave.waterfall.wall;
    yield;for(let i=0;i<wall.length;i++){
      yield;const [x,z]=wall[i],[rx,rz]=CN.grate.pts[i],j=pos.length/3;
      yield;for(const u of [.8,-.09]){
        yield;pos.push(x+(rx-x)*u,LVv.apron-.04,z+(rz-z)*u);
        yield;col.push(cCut.r,cCut.g,cCut.b);
      }
      yield;if(i)idx.push(j-2,j-1,j,j,j-1,j+1);
    }
    yield;const geo=new T.BufferGeometry();yield;geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));yield;geo.setAttribute('color',new T.Float32BufferAttribute(col,3));yield;geo.setIndex(idx);yield;geo.computeVertexNormals();
    yield;for(const r of [...CN.walks.routes,...CN.walks.links,CN.walks.spur])
      for(const {corners,height} of r.bays)shade.slab(corners,height-.075,'Canopy boardwalk decks');
    yield;boardwalks.build();
    yield;dryReach.prepare(geo);
    yield;const land=new T.Mesh(geo,new T.MeshPhongMaterial({vertexColors:true,shininess:6}));yield;dryReach.shoreline(land.material);yield;land.receiveShadow=true;yield;live.add(land);yield;land.name='Canopy Court terrain';yield;const terrainCells=yield* staticSpatialBatchSteps(land,32);yield;registerWaveSouvenirTerrain(land,terrainCells);waveTerrain=waveTerrainCover(land,terrainCells,{x0:P.x0,z0:P.z0,nx,nz,quads:waveQuads});  // live: bake(g) would overwrite the vertex colours
    yield;inlet=inletFigs(live,land,(x,z)=>id[(z-P.z0)*nx+x-P.x0]);
    yield;{
      const gridPosition=geo.attributes.position;
      void compactSettledTerrain(land,terrainCells).then(changed=>{
        if(changed){registerWaveSouvenirTerrain(land,terrainCells);waveTerrain=waveTerrainCover(land,terrainCells,{x0:P.x0,z0:P.z0,nx,nz,quads:waveQuads,gridPosition});}
      });
    }
    // Seal the narrow joint between the sampled terrain and the curved pool wall.
    yield;for(const b of d.recess.walls){
      yield;if(b.x-O<39||b.z>-18.5)continue;
      yield;box(dec,0x84ad60,b.x-O,19.78,b.z-.65,2.55,.42,b.len+.3).rotation.y=b.angle;
    }
    // Cliff faces under the plateau edges (the rims stand on top).
    yield;const cliff=0x9a8f74,PLY=P.poly;
    yield;PLY.forEach((q,i)=>{const r=PLY[(i+1)%PLY.length];if(q[2]==='open'||q[2]==='lip')return;const len=Math.hypot(r[0]-q[0],r[1]-q[1]),top=Math.min(gAt(q[0],q[1]),gAt(r[0],r[1]))-.1;
      box(dec,cliff,(q[0]+r[0])/2,(top+2)/2,(q[1]+r[1])/2,.6,top-2,len+.6).rotation.y=Math.atan2(r[0]-q[0],r[1]-q[1])});
    // Back the south spillway lip where the terrain grid turns into the bluff.
    // Start inside the foot of the end plate and finish inside the south bluff.
    // The upper row follows the exposed edges of the metre-grid turf.
    yield;{
      const lip=z=>T.MathUtils.lerp(gAt(68,0),gAt(68,1),z);
      const edge=[
        [67.53,20.31,.56],[68,lip(.69),.69],[68,gAt(68,1),1],
        [68,gAt(68,2),2],[69,gAt(69,2),2],[69,gAt(69,3),3],
        [69.9,T.MathUtils.lerp(gAt(69,3),gAt(70,3),.9),3],
        [69.9,gAt(69.9,3.56)-.12,3.56]
      ];
      const shoulder=edge.map(([x,y,z],i)=>[x-(i%2?.13:.08),20.07+(y-20.31)*.28,z+(i%2?.05:.10)]);
      const toe=shoulder.map(([x,,z],i)=>[x-.2,18.05+(i%3)*.11,z+.14]);
      const course=(upper,lower,shade,kind)=>{
        const positions=[],indices=[];
        for(let i=0;i<edge.length;i++){
          const a=positions.length/3;
          positions.push(...upper[i],...lower[i]);
          if(i)indices.push(a-2,a-1,a,a,a-1,a+1);
        }
        const section=new T.BufferGeometry();
        section.setAttribute('position',new T.Float32BufferAttribute(positions,3));
        section.setIndex(indices);section.computeVertexNormals();
        rockPart(part(dec,section,shade,0,0,0),kind);
      };
      course(edge,shoulder,0x9a8f74,ROCK.natural);
      course(shoulder,toe,0x746952,ROCK.wet);
    }

  }})();
  // Rims: rock below the bank, clipped planting above (the old flat green slabs are skipped in the box loop).
  // Edges: tall planted rims on the back edges; low railed hedges facing the hub and Works (follow the ground).
  yield;const ridgeSegments=CN.rim.filter(r=>r.ridgeBack);
  yield;const oldTurn=group(live);
  let turnAdded=0; // baked vertices in the refaced east-turn bluff
  yield;for(const r of CN.rim){
    yield;if(r.a[0]<40&&r.b[0]<40&&r.b[1]===-48)continue; // westTerrace wraps both faces
    yield;const turnEnd=r.a[0]===198&&r.a[1]===-96&&r.b[0]===188||r.a[0]===188&&r.a[1]===-104&&r.b[0]===184&&r.b[1]===-118;
    yield;if(rimSection(turnEnd?oldTurn:dec,r,ridgeSegments,CN.geom.sideInlets?.[0]))continue;yield;const [a,b]=[r.a,r.b],len=Math.hypot(b[0]-a[0],b[1]-a[1]),yaw=Math.atan2(b[0]-a[0],b[1]-a[1]),mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2,base=gAt(mx,mz);
    yield;rockPart(box(dec,0x8f8a6e,mx,base-.6,mz,.7,1.6,len+.4),ROCK.natural).rotation.y=yaw;
    yield;rockPart(box(dec,Math.max(a[0],b[0])<=108?0x856850:mx===118?0xaaa79a:0x897862,mx+(mx===118?.2:0),(base+r.h)/2+.2,mz,1,r.h-base-.4,len+(mx===118?.4:.8),.25),ROCK.natural).rotation.y=yaw}
  yield;for(const r of CN.edgeRails){yield;const [a,b]=[r.a,r.b],len=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.ceil(len/2)),pts=[];
    yield;for(let i=0;i<=n;i++){yield;const x=a[0]+(b[0]-a[0])*i/n,z=a[1]+(b[1]-a[1])*i/n,y=gAt(x,z);yield;rod(dec,0xd7a25a,x,y+.65,z,.06,1.3);yield;pts.push([x,y+1.3,z]);
      yield;if(i<n){yield;const x1=a[0]+(b[0]-a[0])*(i+1)/n,z1=a[1]+(b[1]-a[1])*(i+1)/n;yield;const span=Math.hypot(x1-x,z1-z);
        // The fan stairs and the short return ending at the spillway.
        if(r===CN.southRail||r===CN.edgeRails[1]){
          waveOverlook(dec,gAt,(x+x1)/2,y,(z+z1)/2,(z-z1)/span,(x1-x)/span).verge(span);
        }else{
          const mx=(x+x1)/2,mz=(z+z1)/2;
          const leaves=hedgeLeaves(mx,y,mz,span,(x1-x)/span,(z1-z)/span,gAt);
          part(dec,leaves,0x4b8a42,mx,y+.4,mz).rotation.y=-Math.atan2(z1-z,x1-x);
        }
      }
    }
    yield;tube(dec,0xd7a25a,pts,.06)}
  yield;const riverWater=yield* canopyWaterSteps(live,CN,d.pools.wave.waterfall,O,dryReach.tide);
  // The separate hub channel still uses this tile.
  yield;const flowCanvas=document.createElement('canvas');yield;flowCanvas.width=64;yield;flowCanvas.height=64;
  yield;{yield;const c2=flowCanvas.getContext('2d');yield;c2.fillStyle='rgba(255,255,255,0)';yield;c2.fillRect(0,0,64,64);yield;for(let i=0;i<26;i++){yield;c2.fillStyle='rgba(255,255,255,'+(.15+Math.random()*.25)+')';yield;c2.fillRect(Math.random()*64,Math.random()*64,4+Math.random()*10,1.5)}}
  yield;const capBlue=0x14686b,brass=0xffbe50;
  // The ring screen follows the same nine chords as the apron. Seat each
  // panel in cast sockets at the bends, on a drowned stone sill between two
  // coursed abutments, all inside the .22 m collision radius. A thin stone
  // facing then carries each abutment round its bank.
  yield* (function* ringScreen(){
    const {pts,h:top,bar}=CN.grate,low=LVv.water-.1,high=top-.16;
    const postRadius=.15,picket=.06,iron=0x214d55,enamel=0x378687;
    const stock=new T.CylinderGeometry(1,1,1,10,1,true);
    const shoe=new T.CylinderGeometry(.18,.21,1,12);
    function turned(profile){
      return new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),12);
    }
    // The lower lip sits inside the post. Keep both profiles within the
    // old 12-sided envelopes and leave the rail and picket stock exact.
    const band=turned([[.14,-.5],[.19,-.32],[.19,.30],[.178,.5]]);
    const crown=turned([[.185,-.5],[.21,-.5],[.165,.16],[.133,.5],[0,.5]]);
    const socket=new T.CylinderGeometry(.195,.18,1,12);
    const bolt=new T.LatheGeometry([new T.Vector2(.045,-.011),new T.Vector2(.039,.011),new T.Vector2(0,.011)],6);
    const satin=[.44,.04],gold=[.48,.34],hardware=[.52,.38];
    function finish(mesh,surface){
      mesh.userData.ringGrateFinish=surface;
      return mesh;
    }
    function pipe(x,y,z,r,len,color){
      const m=part(dec,stock,color,x,y,z);
      m.scale.set(r,len,r);return m;
    }
    const honed=[.86,0],damp=[.52,0],q90=Math.PI/2;
    // The river coping's own sandstone, shaded the way its kerb stones are.
    const stone=(i,shade)=>new T.Color([0xd6bf9d,0xdccaae,0xc9b697,0xcfbda4,0xe0ceb1][i]).multiplyScalar(shade).getHex();
    // Count what the masonry adds, so the bake's measured fixtures still match.
    function cut(mesh,surface,displaced=0){
      const g=mesh.geometry;
      mesh.userData.grateAdded=(g.index?.count??g.attributes.position.count)-displaced;
      return finish(mesh,surface);
    }
    function solid(positions,normals,indices){
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
      if(normals)g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
      g.setIndex(indices);return g;
    }
    // One dressed block, z0 to z1 along the return. Rings are [inset, height,
    // normal tilt] and roll the arrises. The first block of each course ends
    // in a half-round cutwater about the screen post.
    function block(half,z0,z1,rings,{nose=false,lid=false,r=.022,steps=2}={}){
      const rim=[],P=[],N=[],I=[],q=q90;
      const arc=(x,z,radius,turn,sweep,n)=>{
        for(let k=0;k<=n;k++){
          const a=turn+sweep*k/n;
          rim.push([x,z,radius,Math.sin(a),Math.cos(a)]);
        }
      };
      arc(half-r,z1-r,r,0,q,steps);
      if(nose)arc(0,z0,half,q,2*q,8);
      else{arc(half-r,z0+r,r,q,q,steps);arc(r-half,z0+r,r,2*q,q,steps)}
      arc(r-half,z1-r,r,3*q,q,steps);
      const n=rim.length;
      rings.forEach(([inset,y,tilt],j)=>rim.forEach(([x,z,radius,a,b],k)=>{
        P.push(x+(radius-inset)*a,y,z+(radius-inset)*b);
        N.push(a*Math.cos(tilt),Math.sin(tilt),b*Math.cos(tilt));
        if(!j)return;
        const u=(j-1)*n+k,v=(j-1)*n+(k+1)%n;
        I.push(u,v,u+n,v,v+n,u+n);
      }));
      if(lid)for(let k=1,o=n*(rings.length-1);k<n-1;k++)I.push(o,o+k,o+k+1);
      return solid(P,N,I);
    }
    // Worn arrises, with the face normals eased so each stone reads pillowed.
    const dressed=(a,b)=>[[.035,a,-1.3],[.01,a+.01,-.75],[0,a+.035,-.1],[0,b-.035,.1],[.01,b-.01,.75],[.035,b,1.3]];
    // Drowned kerb under one chord, mitred to its neighbours at the posts.
    function sill(i){
      const P=[],N=[],I=[],side=k=>{
        const dx=pts[k][0]-pts[k-1][0],dz=pts[k][1]-pts[k-1][1],l=Math.hypot(dx,dz);
        return [dz/l,-dx/l];
      };
      const here=side(i),base=LVv.apron;
      const profile=[[-.205,-.3,0],[-.205,.105,0],[-.188,.144,.8],[-.15,.16,q90],[.15,.16,q90],[.188,.144,.8],[.205,.105,0],[.205,-.3,0]];
      for(const k of [i-1,i]){
        const other=k===i?side(Math.min(i+1,pts.length-1)):side(Math.max(k,1));
        let mx=here[0]+other[0],mz=here[1]+other[1];
        const l=Math.hypot(mx,mz);mx/=l;mz/=l;
        const reach=1/(mx*here[0]+mz*here[1]);
        for(const [v,y,tilt] of profile){
          const sign=Math.sign(v)*Math.cos(tilt);
          P.push(pts[k][0]+mx*v*reach,base+y,pts[k][1]+mz*v*reach);
          N.push(here[0]*sign,Math.sin(tilt),here[1]*sign);
        }
      }
      const n=profile.length;
      for(let k=1;k<n;k++)I.push(k-1,k-1+n,k,k,k-1+n,k+n);
      return solid(P,N,I);
    }
    // Cast foot that seats each rail post on the coping.
    const flange=turned([[.172,-.5],[.172,.05],[.153,.5]]);
    // Tie-rod washers on the water face.
    const washer=new T.LatheGeometry([[.098,-.02],[.098,.008],[.086,.018],[0,.018]].map(([r,y])=>new T.Vector2(r,y)),16);
    // Sink the feet through the dry mesh, including the sloping end banks.
    // The darker lower bars meet the upper ones inside the submerged rail.
    const foot=LVv.apron-.46;
    for(const [i,[x,z]] of pts.entries()){
      yield;
      const casting=(geo,a,b,color,u=x,v=z)=>{
        const mesh=part(dec,geo,color,u,(a+b)/2,v);
        mesh.scale.y=b-a;
        return mesh;
      };
      const abutment=i===0||i===pts.length-1;
      if(!abutment)casting(shoe,foot,low+.13,iron);  // the end posts stand in stone
      finish(pipe(x,(low+high)/2,z,postRadius,high-low,capBlue),satin);
      finish(casting(band,top-.37,top-.30,brass),gold);
      finish(casting(socket,top-.31,top-.05,capBlue),satin);
      finish(casting(crown,top-.055,top,enamel),satin);
      if(abutment){
        const [a,b]=d.pools.wave.waterfall.wall[i],len=Math.hypot(a-x,b-z);
        const yaw=Math.atan2(a-x,b-z),ux=(a-x)/len,uz=(b-z)/len;
        const lay=(geo,color,surface)=>{
          const mesh=part(dec,geo,color,x,0,z);
          mesh.rotation.y=yaw;
          return cut(mesh,surface);
        };
        // This return retains the bank, .8 m above the river. Carry stone up
        // to the turf on the old plate line: a plinth wet past the waterline,
        // two bonded courses and a weathered coping over a recessed core.
        const base=LVv.apron-.06,ledge=LVv.water+.07,bed=ledge+.415,seat=bed+.415,cope=seat+.18;
        const core=box(dec,stone(2,.3),x+ux*(len+.068)/2,(base+seat)/2-.008,z+uz*(len+.068)/2,.3,seat-base-.02,len-.092);
        core.rotation.y=yaw;
        // The core also accounts for the plates, bolts and shoe it replaces.
        cut(core,honed,5*36+4*bolt.index.count+shoe.index.count);
        lay(block(.205,0,len,[[0,base,0],[0,ledge-.06,0],[.012,ledge-.018,.6],[.07,ledge,1.4]],{nose:true,r:.07}),stone(2,.5),damp);
        for(const [from,to,y,h,half,tone] of [
          [0,.342,ledge-.005,bed,.184,2],[.348,.67,ledge-.005,bed,.178,0],[.676,1,ledge-.005,bed,.183,3],
          [0,.526,bed,seat,.179,0],[.532,1,bed,seat,.184,2]
        ]){
          yield;
          lay(block(half,from*len,to*len,dressed(y,h),{nose:!from,r:.035,steps:1}),stone(tone,y<bed?.8:.89),honed);
        }
        const bullnose=[[.075,seat-.005,-1.4],[.012,seat-.005,-1.2],[0,seat+.015,0],[0,cope-.08,.1],[.006,cope-.042,.35],[.018,cope-.014,.8],[.036,cope,q90]];
        lay(block(.21,0,len*.435,bullnose,{nose:true,lid:true,r:.075}),stone(1,.97),honed);
        lay(block(.21,len*.441,len,bullnose,{lid:true,r:.075}),stone(0,.97),honed);
        // Run the guard's own handrail over the coping into a matching post.
        const reach=len-.21,px=x+ux*reach,pz=z+uz*reach;
        for(const [u,v] of [[x,z],[px,pz]])cut(casting(flange,cope-.03,cope+.035,iron,u,v),satin);
        cut(pipe(px,(cope+high)/2-.02,pz,postRadius,high-cope+.04,capBlue),satin);
        cut(casting(band,top-.37,top-.30,brass,px,pz),gold);
        cut(casting(socket,top-.31,top-.05,capBlue,px,pz),satin);
        cut(casting(crown,top-.055,top,enamel,px,pz),satin);
        const rail=cut(pipe((x+px)/2,high,(z+pz)/2,.103,reach-.16,enamel),satin);
        rail.rotation.set(Math.PI/2,yaw,0,'YXZ');
        const water=i?-1:1;
        for(const t of [.263,.766]){
          const u=x+ux*len*t,v=z+uz*len*t,y=(bed+seat)/2;
          for(const [geo,out,color,surface] of [[washer,.18,0x205f64,satin],[bolt,.203,0x578082,hardware]]){
            const head=part(dec,geo,color,u+uz*water*out,y,v-ux*water*out);
            head.rotation.set(0,yaw,water*-Math.PI/2,'YXZ');
            cut(head,surface);
          }
        }
      }
      if(!i)continue;
      const [a,b]=pts[i-1],dx=x-a,dz=z-b,len=Math.hypot(dx,dz);
      cut(part(dec,sill(i),stone(i%3?2:3,.5),0,0,0),damp);
      for(const [y,r,c] of [[low,.087,iron],[high,.103,enamel]])
        pipe((x+a)/2,y,(z+b)/2,r,len-.16,c).rotation.set(Math.PI/2,Math.atan2(dx,dz),0,'YXZ');
      // Equal clear openings, including the two beside the thicker posts.
      const inset=postRadius-picket,run=len-2*inset,n=Math.ceil(run/bar);
      for(let j=1;j<n;j++){
        yield;
        const t=(inset+run*j/n)/len,u=a+dx*t,v=b+dz*t;
        pipe(u,(foot+low)/2,v,picket,low-foot,iron);
        pipe(u,(low+high)/2,v,picket,high-low,0x326f79);
      }
    }
    // Face the cut banks from the last river coping stone to each abutment.
    // Cache the same metre cells, plateau cut and diagonal used by the
    // terrain pass. No boardwalk or pier recess crosses these two banks.
    const land=CN.geom,sheet=new Map();
    function cellFaces(x,z){
      const key=x+','+z;
      if(!sheet.has(key)){
        const corner=(u,v)=>[u,Math.fround(land.groundAt(u,v)),v];
        const a=corner(x,z),b=corner(x+1,z),c=corner(x,z+1),e=corner(x+1,z+1);
        const inside=[a,b,c,e].filter(([u,,v])=>land.onPlateau(u,v)).length;
        sheet.set(key,inside<3?[]:[[a,c,b],[b,c,e]]);
      }
      return sheet.get(key);
    }
    // Part of a convex polygon on one side of a plane. Shared edges are cut
    // in one fixed order, so neighbouring triangles get the identical point.
    function trim(poly,f,at,side){
      const out=[];
      poly.forEach((a,i)=>{
        const b=poly[(i+1)%poly.length],u=side*(f(a)-at),v=side*(f(b)-at);
        if(u>=0)out.push(a);
        if(u*v<0){
          const [p,q,s,t]=a[0]>b[0]||a[0]===b[0]&&a[2]>b[2]?[b,a,v,u]:[a,b,u,v];
          out.push(p.map((c,k)=>c+(q[k]-c)*s/(s-t)));
        }
      });
      return out.length>2?out:null;
    }
    // Clip to a course and split once more at the bevels. Keep x and z
    // fixed, even on folds. Offsetting along a smoothed normal can uncover
    // the last column of terrain at the south return.
    function dress(edges,full,area,home,color,surface,kind){
      const P=[],I=[],foot=[],weld=new Map(),open=new Map();
      const bevels=edges.filter(e=>e.w),side=edges.at(-1).f;
      const fades=edges.slice(2,4).filter(e=>e.t===0);
      const lift=v=>bevels.reduce((h,{f,t,w})=>Math.min(h,t+(full-t)*Math.max(0,f(v))/w),full);
      for(let z=area[2];z<area[3];z++)for(let x=area[0];x<area[1];x++){
        for(const face of cellFaces(x,z)){
          let piece=face;
          for(const {f} of edges)if(!(piece=trim(piece,f,0,1)))break;
          if(!piece)continue;
          let parts=[piece];
          for(const {f,w} of bevels)parts=parts.flatMap(p=>[trim(p,f,w,1),trim(p,f,w,-1)]).filter(Boolean);
          // Where the two fades meet, cut along their bisector too. A
          // triangle linking three points on the rim would lie flat on turf.
          for(const {f,w} of fades){
            const seam=v=>f(v)-side(v);
            const inBevel=(p,d)=>p.reduce((n,v)=>n+d(v),0)<w*p.length;
            parts=parts.flatMap(p=>inBevel(p,f)&&inBevel(p,side)
              ?[trim(p,seam,0,1),trim(p,seam,0,-1)].filter(Boolean):[p]);
          }
          for(const p of parts){
            const id=p.map(v=>{
              const key=Math.fround(v[0])+','+Math.fround(v[2]);
              if(!weld.has(key)){
                const k=lift(v);
                weld.set(key,foot.length);foot.push(v);
                P.push(v[0],v[1]+k,v[2]);
              }
              return weld.get(key);
            });
            for(let k=2;k<id.length;k++)
              if(id[0]!==id[k-1]&&id[k-1]!==id[k]&&id[k]!==id[0])I.push(id[0],id[k-1],id[k]);
          }
        }
      }
      if(!I.length)return;
      for(let i=0;i<I.length;i+=3)for(let k=0;k<3;k++){
        const a=I[i+k],b=I[i+(k+1)%3];
        if(!open.delete(b+','+a))open.set(a+','+b,[a,b]);
      }
      // Smooth each dressed face, then close exposed edges into the bank
      // with separate hard normals. The brow and foot already die to zero.
      const face=solid(P,null,I);
      face.computeVertexNormals();
      const N=[...face.attributes.normal.array];
      for(const [a,b] of open.values()){
        const [x,y,z]=foot[a],[u,h,v]=foot[b],A=P[3*a+1],B=P[3*b+1];
        if(A===y&&B===h)continue;
        const len=Math.hypot(u-x,v-z),k=P.length/3;
        P.push(x,A,z,x,y-.03,z,u,B,v,u,h-.03,v);
        for(let j=0;j<4;j++)N.push((z-v)/len,0,(u-x)/len);
        I.push(k,k+1,k+2,k+2,k+1,k+3);
      }
      const g=solid(P,N,I);
      // Some of these straddle the 72 m seam. Centre a true enclosing sphere
      // on the abutment post to keep them in the guard's own two cells.
      let reach=0;
      for(let i=0;i<P.length;i+=3)reach=Math.max(reach,Math.hypot(P[i]-home.x,P[i+1]-home.y,P[i+2]-home.z));
      g.boundingSphere=new T.Sphere(home.clone(),reach+1e-4);
      cut(part(dec,g,color,0,0,0),surface).userData.bankFacing=kind;
    }
    const thick=.05,toeLine=LVv.apron+.03,tide=LVv.water+.07,brow=LVv.water+.31,r8=Math.SQRT1_2;
    // Joints as [x, z, heading x, heading z, reach up the bank]. Each tight
    // corner fans about one point out in the water.
    for(const [i,hand,bank] of [
      [0,1,[[60.05,-25.6,-1,0,.5],[59,-25.6,-1,0,1.1],[58.2,-25.2,-r8,r8,1.1],[57.5,-24.4,0,1,1.1],[57.45,-23.2,0,1,1.1],[57.45,-22,0,1,1.1]]],
      [pts.length-1,-1,[[74.5,-1.35,0,1,.6],[74.5,-.7,0,1,1.1],[74.5,.5,-r8,r8,1.1],[73.3,.6,-1,0,1.1],[72.25,.6,-1,0,1.1],[71.2,.6,-1,0,1.1],[70.2,.6,-1,0,1.1]]]
    ]){
      const [x,z]=pts[i],[a,b]=d.pools.wave.waterfall.wall[i],len=Math.hypot(a-x,b-z),u=(a-x)/len,v=(b-z)/len;
      const home=new T.Vector3(x,LVv.water,z),mid=(toeLine+tide)/2;
      const between=line=>[line[0],...line.slice(1).map((e,k)=>{
        const s=line[k],p=s[2]+e[2],q=s[3]+e[3],l=Math.hypot(p,q);
        return [(s[0]+e[0])/2,(s[1]+e[1])/2,p/l,q/l,Math.min(s[4],e[4])];
      }),line.at(-1)];
      // Along the abutment the facing runs in behind the plinth face and
      // covers the whole hump of turf there.
      const toe=[0,.5,1].map(t=>[x+u*len*t,z+v*len*t,u,v,-.1]);
      for(const line of [[...bank,[x,z,u,v,1.1]],toe]){
        for(const [joints,lo,hi,tones,surface,gap] of [
          [line,toeLine,brow,[[2,.3]],damp,0],  // mortar bed
          [line,toeLine,mid,[[2,.46],[3,.5],[0,.44]],damp,.008],
          [between(line),mid,tide,[[3,.5],[2,.52],[0,.46]],damp,.008],
          [line,tide,brow,[[1,.9],[0,.93],[3,.92]],honed,.008]
        ])for(let k=1;k<joints.length;k++){
          yield;
          const s=joints[k-1],e=joints[k],cx=e[0]-s[0],cz=e[1]-s[1],l=Math.hypot(cx,cz);
          const wx=hand*cz/l,wz=-hand*cx/l;
          const joint=gap?{t:.028,w:.035}:{},fade={t:0,w:.075};
          // Stop the water side at the actual toe contour. A fixed width
          // cuts across the north fan before it reaches the bed.
          const area=[
            Math.floor(Math.min(s[0],e[0]))-2,Math.ceil(Math.max(s[0],e[0]))+2,
            Math.floor(Math.min(s[1],e[1]))-2,Math.ceil(Math.max(s[1],e[1]))+2
          ];
          dress([
            {f:([x,,z])=>(x-s[0])*s[2]+(z-s[1])*s[3]-gap,...joint},
            {f:([x,,z])=>(e[0]-x)*e[2]+(e[1]-z)*e[3]-gap,...joint},
            {f:([,y])=>y-lo-(lo===toeLine?0:gap),...(lo===toeLine?fade:joint)},
            {f:([,y])=>hi-y-(hi===brow?0:gap),...(hi===brow?fade:joint)},
            {f:([x,,z])=>(x-s[0])*wx+(z-s[1])*wz+s[4],...fade}
          ],gap?thick:.016,area,home,stone(...tones[k%tones.length]),surface,gap?'stone':'mortar');
        }
      }
    }
  })();
  // Walkways: planks follow the real collision profile; posts to the ground wherever the deck is over the
  // channel; arched spans get curved stringers and timber rails with taller newel posts (Japanese footbridge feel).
  // Recessed dark joints beneath the tread faces. All details go into
  // the existing static Canopy batch, with no changes to the span profile.
  yield;const plazaPad=GM.pads.find(p=>p.id==='plaza');
  yield;const lagoonFurniture=lagoonTrim(live,d,plazaPad,under,shade,warmArt);
  yield;lagoonEdging.build(dec,[[199,-28.7],[212,-28]]);
  // Mounted separately from the terrain bake: the source span, its handrails
  // and any late-loading art must disappear together on the strike frame.
  yield;const sourceDeck=group(live),fallbacks=new Map();
  yield;const backup=(key,parent)=>{
    const root=group(parent);root.name='Timber backup '+key;fallbacks.set(key,root);return root;
  };
  yield;yield* (function*(){for(const [key,sp] of Object.entries(CN.spans)){
    yield;const parent=key==='source'?sourceDeck:live;
    yield;const bridgeShade=key==='source'?sceneryShadows(sourceDeck):shade;
    yield;const trim=key==='source'?group(parent):dec,slab=backup(key,parent);
    yield;const half=sp.half,ridge=key==='ridge';
    yield;for(const s of sp.segs){
      yield;const yaw=Math.atan2(s.ux,s.uz);
      yield;const point=(u,v,h)=>[s.a[0]+s.ux*u-s.uz*v,s.spine(u)+h,s.a[1]+s.uz*u+s.ux*v];
      yield;const at=(u,v,y)=>[s.a[0]+s.ux*u-s.uz*v,y,s.a[1]+s.uz*u+s.ux*v];
      yield;const a=at(0,-half,s.spine(0)-.12),b=at(s.L,-half,s.spine(s.L)-.12);
      yield;const c=at(s.L,half,b[1]),e=at(0,half,a[1]),span=[a,b,c,e];
      yield;bridgeShade.slab(span.map(p=>[p[0],p[2]]),span.map(p=>p[1]),'Canopy timber bridges');
      yield;for(const side of [-1,1]){
        yield;const v=side*(half+.105),A=s.r0,B=s.r1;
        yield;bridgeShade.rod(at(A,v,s.spine(A)+1.12),at(B,v,s.spine(B)+1.12),.091,'Canopy bridge rails',5);
        yield;for(const u of [A,(A+B)/2,B])bridgeShade.rod(at(u,v,s.spine(u)),at(u,v,s.spine(u)+1.16),.088,'Canopy bridge posts',4);
      }
      yield;s.tops.forEach((h,i)=>{
        const a=s.cuts[i],b=s.cuts[i+1],[x,,z]=point((a+b)/2,0,0);
        box(slab,0xae7549,x,h-.176,z,half*2,.352,b-a).rotation.y=yaw;
      });
      yield;for(const side of [-1,1]){
        yield;const v=side*(half+.105);
        function rail(a,b,y,r,c,offset=v){
          const n=Math.max(2,Math.ceil((b-a)/.68));
          const path=Array.from({length:n+1},(_,j)=>new T.Vector3(...point(a+(b-a)*j/n,offset,y)));
          part(trim,new T.TubeGeometry(new T.CatmullRomCurve3(path),n,r,6,false),c);
        }
        yield;rail(0,s.L,-.37,.14,0x70432a,side*(half-.13));
        yield;rail(s.r0,s.r1,1.12,.093,0x955831);
        yield;rail(s.r0,s.r1,.47,.046,0xb88051);
        yield;const n=Math.ceil((s.r1-s.r0)/1.61);
        yield;for(let j=0;j<=n;j++){
          yield;const u=s.r0+(s.r1-s.r0)*j/n,[x,y,z]=point(u,v,0);
          yield;const end=j===0||j===n,r=end?.123:.083;
          yield;const mast=(h,R,H,C)=>part(trim,new T.CylinderGeometry(R,R,H,8),C,x,y+h,z);
          yield;mast(.435,r,1.56,0x77462d);
          yield;mast(-.085,r+.03,.19,capBlue);
          yield;mast(1.04,r+.024,.064,brass);
          yield;mast(1.21,r+.035,.126,capBlue);
          yield;if(ridge&&side===1&&j%3===0){
            yield;for(const [h,w,H,c] of [[1.31,.31,.1,0x623c24],[1.49,.23,.27,0xffd589],[1.68,.32,.12,0x70462a]])
              box(trim,c,x,y+h,z,w,H,w).rotation.y=yaw;
          }else if(end){
            mast(1.395,.124,.25,j?0x248683:0xffed95);
            mast(1.55,.156,.06,brass);mast(1.605,.17,.065,capBlue);
          }
        }
        yield;if(!ridge)for(const u of [.35,1.86,s.L-1.86,s.L-.35]){
          const [x,y,z]=point(u,side*(half-.25),0),floor=gAt(x,z);
          if(y-floor<.51)continue;
          if(key==='west'||key==='outlet')dryReach.footing(x,z);
          rod(trim,post,x,(floor+y-.29)/2,z,.15,y-.29-floor);
        }
      }
    }
    yield;if(ridge)for(let i=1;i<sp.segs.length;i++){
      const a=sp.segs[i-1],b=sp.segs[i];
      for(const side of [-1,1]){
        const w=side*(half+.105);
        const end=(s,u,y)=>[s.a[0]+s.ux*u-s.uz*w,s.spine(u)+y,s.a[1]+s.uz*u+s.ux*w];
        for(const [h,r,color] of [[1.12,.092,0x955831],[.47,.046,0xb88051]])
          tube(trim,color,[end(a,a.r1,h),end(b,b.r0,h)],r);
      }
    }
    yield;bake(slab);
    yield;if(key==='source'){yield;const sourceTrim=bake(trim);yield;if(sourceTrim?.geometry.attributes.position.count===16608)indexStaticStone(sourceTrim);yield;bridgeShade.build()}
  }})();
  yield;const entranceView=bankEntrance(live,sourceDeck,d,scene);
  yield;yield* (function*(){{
    // Keep curved deck outlines, original pier piles and guest seat anchors.
    // The structural bed also closes the saw cuts beneath the individual boards.
    yield;for(const p of [...GM.pads,{id:'pier',outline:CN.pier.outline,h:CN.pier.h}]){
      yield;if(p.id==='entry')continue; // Sandstone checkpoint at the terrace.
      yield;if(p.id==='cove')continue; // Walk 03 crosses here to its own bridge landing.
      yield;const pad=backup(p.id,live);
      yield;if(p.id==='pavilion'||p.id==='junction')continue; // fitted as full walking bays below
      yield;const outline=p.outline||[[p.x0,p.z0],[p.x1,p.z0],[p.x1,p.z1],[p.x0,p.z1]];
      yield;shade.slab(outline,p.h-.075,'Canopy timber platforms');
      yield;const shape=new T.Shape(outline.map(([x,z])=>new T.Vector2(x,-z)));
      yield;const depth=p.id==='pier'?.40:.24;
      yield;part(dec,new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false}),0x714329,0,p.h+.009-depth,0).rotation.x=-Math.PI/2;
      yield;part(pad,new T.ShapeGeometry(shape),0xaf7546,0,p.h+.035,0).rotation.x=-Math.PI/2;
    }
    yield;const fork=backup('spur',live);
    yield;for(const {corners:[a,b,c],height,length} of CN.walks.spur.bays)
      box(fork,0xae7549,(a[0]+c[0])/2,height-.18,(a[1]+c[1])/2,2.8,.36,length).rotation.y=Math.atan2(b[1]-a[1],a[0]-b[0]);
    yield;bake(fork);
    yield;const pier=CN.pier;
    yield;const links=backup('links',live),plants=backup('planters',live);
    yield;for(const {bays} of CN.walks.links)for(const {corners,height} of bays){
      const shape=new T.Shape(corners.map(([x,z])=>new T.Vector2(x,-z)));
      part(links,new T.ExtrudeGeometry(shape,{depth:.35,bevelEnabled:false}),0xae7549,0,height-.35,0).rotation.x=-Math.PI/2;
    }
    // Use the same axial profile for the original depth and the visible turnings.
    // Selected rings on the painted fittings share a normal across the shoulder.
    function fitting(profile,sides=8){
      const p=[],normal=[],index=[];
      for(let j=1;j<profile.length;j++){
        const [r,y,lower]=profile[j-1],[R,Y,upper]=profile[j],len=Math.hypot(Y-y,R-r),base=p.length/3;
        for(let i=0;i<sides;i++){
          const a=i*Math.PI/(sides/2),x=Math.sin(a),z=Math.cos(a);
          p.push(r*x,y,r*z,R*x,Y,R*z);
          for(let k=0;k<2;k++){
            const up=k?upper:lower;
            if(sides===8||up===undefined)normal.push(x*(Y-y)/len,(r-R)/len,z*(Y-y)/len);
            else{
              const radial=Math.sqrt(1-up*up);
              normal.push(x*radial,up,z*radial);
            }
          }
          const b=base+2*i,c=base+2*((i+1)%sides);
          if(r)index.push(b,c,b+1);
          if(R)index.push(b+1,c,c+1);
        }
      }
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(p,3));
      g.setAttribute('normal',new T.Float32BufferAttribute(normal,3));
      return g.setIndex(index);
    }
    const fittings=[
      [[[0,-.29],[.096,-.29],[.13,.058,.30],[.096,.106]],capBlue,0,.37],
      [[[.096,.106],[.096,.96]],post,0,.70],
      [[[.096,.96],[.119,1.023]],brass,.58,.40],
      [[[.119,1.023],[.119,1.192],[.133,1.206,.62],[.069,1.2415,1],[0,1.2415]],capBlue,0,.37]
    ];
    const depth=fittings.map(([profile,color])=>[fitting(profile),color]);
    const turns=fittings.map(([profile,hex,metalness,roughness])=>{
      const geo=fitting(profile,12),count=geo.attributes.position.count,tint=new T.Color(hex);
      const color=new Uint16Array(count*3),mr=new Uint8Array(count*2);
      const rgb=tint.toArray().map(v=>Math.round(v*65535));
      for(let i=0;i<count;i++){
        color.set(rgb,i*3);
        mr[i*2]=Math.round(metalness*255);mr[i*2+1]=Math.round(roughness*255);
      }
      geo.setAttribute('color',new T.BufferAttribute(color,3,true));
      geo.setAttribute('parkMR',new T.BufferAttribute(mr,2,true));
      return geo;
    });
    deckGuardGeometry=mergeGeometries(turns);
    for(const geo of turns)geo.dispose();
    deckGuardMaterial=new T.MeshStandardMaterial({vertexColors:true,envMap:finishAsset?.existingProbe?.()??null,envMapIntensity:.65});
    deckGuardMaterial.name='Canopy deck guards · painted sockets, brass and cedar';
    deckGuardMaterial.onBeforeCompile=finishShader;
    deckGuardMaterial.customProgramCacheKey=()=>'park-mr-1';
    function deckPost(x,y,z){
      for(const [geo,color] of depth){
        part(dec,geo,color,x,y,z).userData.deckGuard=geo===depth[0][0]?'shoe':true;
      }
    }
    // Plane both top edges of the cedar. The ends terminate inside
    // the sockets, clear of the brass below and the sloping lids above.
    const stock=new T.BufferGeometry(),faces=[];
    const section=[[-1,-1],[1,-1],[1,.62],[.62,1],[-.62,1],[-1,.62]];
    for(let i=0;i<section.length;i++){
      const a=section[i],b=section[(i+1)%section.length];
      faces.push(...a,-.5,...b,-.5,...b,.5,...a,-.5,...b,.5,...a,.5);
    }
    stock.setAttribute('position',new T.Float32BufferAttribute(faces,3));
    stock.computeVertexNormals();
    function deckRails(x,y,z,dx,dz,L){
      for(const [h,r,c] of [[1.11,.0775,0x955831],[.49,.046,0xb88051]]){
        const beam=part(dec,stock,c,x+dx/2,y+h,z+dz/2);
        beam.scale.set(r,r,L);beam.rotation.y=Math.atan2(dx,dz);
      }
    }
    yield;for(const guard of pier.guards){
      yield;const {a:[x,z],b:[u,v]}=guard;
      yield;const dx=u-x,dz=v-z,L=Math.hypot(dx,dz),n=Math.ceil(L/1.61);
      yield;deckRails(x,pier.h,z,dx,dz,L);
      yield;for(let k=0;k<n+Number(guard===pier.guards.at(-1));k++){
        yield;const X=x+dx*k/n,Z=z+dz*k/n;
        yield;deckPost(X,pier.h,Z);
        yield;if(k%2===0){
          yield;const floor=gAt(X,Z);
          yield;if(floor<pier.h-.35)box(fallbacks.get('pier'),post,X,(floor+pier.h-.3)/2,Z,.3,pier.h-.3-floor,.3);
        }
      }
      yield;const X=x+dx*.46+dz/L*.67,Z=z+dz*.46-dx/L*.67;
      yield;part(plants,new T.CylinderGeometry(.62,.43,.72,10),0xac6031,X,pier.h-.06,Z);
      yield;ball(plants,0x478d3c,X,pier.h+.55,Z,.78,.49,.75);
    }
    // Rest pavilion: the pier's rail, on the open edges only.
    yield;const rest=CN.rest,family='Canopy timber platforms';
    yield;for(const {a:[x,z],b:[u,v]} of rest.guards){
      yield;const dx=u-x,dz=v-z,L=Math.hypot(dx,dz),n=Math.ceil(L/1.61);
      yield;deckRails(x,rest.h,z,dx,dz,L);
      yield;for(let k=0;k<=n;k++){
        yield;const X=x+dx*k/n,Z=z+dz*k/n;
        // Neighbouring runs share a corner post.
        yield;if(k===n&&rest.guards.some(g=>g.a[0]===u&&g.a[1]===v))continue;
        yield;deckPost(X,rest.h,Z);
      }
    }
    // One shade tree grows through the deck. Its clear trunk keeps the crown
    // above the umbrellas; the low planting stays inside the seat.
    yield;const {tree}=rest;
    yield;under.add('Shade',tree.x,rest.h+.3,tree.z,.7,.82).src='rest';
    yield;rest.plants.forEach(([key,x,z,s],i)=>{under.add(key,x,rest.h+.38,z,i*2.1,s).src='rest'});
    // The Food Court's own table and parasol. Static, so its silhouettes stay in the cached sun tile.
    yield;const picnic=backup('rest',live);yield;fallbacks.delete('rest');
    yield;for(const [i,{x,z}] of rest.tables.entries()){
      yield;const kit=d.palm.court.kit,y=rest.h,edge=kit.shadeH-kit.shadeR*(.18+.145*kit.shadeR);
      yield;shade.round(x,y+kit.tableH-.06,z,kit.tableR,kit.tableR,.12,family);
      yield;shade.umbrella(x,y+edge,z,kit.shadeR,kit.shadeH-edge,family);
      yield;shade.rod([x,y,z],[x,y+edge+.4,z],.055,family);
      yield;part(picnic,new T.CylinderGeometry(kit.tableR,kit.tableR,.12,12),0xb8733c,x,y+kit.tableH-.06,z);
      yield;part(picnic,new T.CylinderGeometry(.055,.055,kit.shadeH,8),0x8a4a28,x,y+kit.shadeH/2,z);
      yield;part(picnic,new T.ConeGeometry(kit.shadeR,kit.shadeH-edge,12),i?0x2aaeb0:0xf0ae35,x,y+(edge+kit.shadeH)/2,z);
      yield;for(const side of [-1,1]){
        yield;shade.box(x+side*kit.seat,y+kit.seatH-.05,z,kit.seatD,.1,kit.seatL,family);
        yield;shade.box(x,y+kit.seatH-.05,z+side*kit.seat,kit.seatL,.1,kit.seatD,family);
        yield;box(picnic,0xb8733c,x+side*kit.seat,y+kit.seatH-.05,z,kit.seatD,.1,kit.seatL);
        yield;box(picnic,0xb8733c,x,y+kit.seatH-.05,z+side*kit.seat,kit.seatL,.1,kit.seatD);
      }
    }
    yield;shade.box(tree.x,rest.h+tree.seat/2,tree.z,2*tree.r,tree.seat,2*tree.r,family);
    yield;bake(picnic).castShadow=false;
    yield;loadCourtPicnic(model=>{
      const parts=[],material=model.getObjectByName('Picnic')?.material;
      rest.tables.forEach(({x,z},i)=>{
        const set=[];
        for(const name of ['Picnic',i?'Lagoon':'Mango']){
          const src=model.getObjectByName(name)?.geometry;
          if(!src?.attributes.color)continue;
          // The kit is packed. Unpack once to draw both sets as a single mesh.
          const geo=new T.BufferGeometry();
          for(const key of ['position','normal','color']){
            const a=src.attributes[key],flat=new Float32Array(a.count*3);
            for(let k=0;k<a.count;k++){flat[3*k]=a.getX(k);flat[3*k+1]=a.getY(k);flat[3*k+2]=a.getZ(k)}
            geo.setAttribute(key,new T.BufferAttribute(flat,3));
          }
          geo.setIndex(Array.from(src.index.array));
          set.push(geo);
        }
        if(set.length===2)for(const geo of restParasol(...set))parts.push(geo.translate(x,rest.h,z));
      });
      if(!material||parts.length!==4)return;
      const seats=new T.Mesh(mergeGeometries(parts),material);
      for(const geo of parts)geo.dispose();
      seats.name='Canopy pavilion tables';seats.castShadow=false;seats.receiveShadow=true;
      live.add(seats);picnic.removeFromParent();
      picnic.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});
    });
    yield;bake(links);yield;bake(plants);
    yield;boardwalks.crossings(fallbacks);
    yield;dryReach.finish();
    yield;for(const [x,z] of [[79,-26],[86,-21]]){
      // Retain all six original sun proxy slabs for each bay.
      yield;const reach=v=>x===79?2*v+1:3*v;
      yield;const height=(u,v)=>pier.h+3.95+.12*u*v+1.18*(1-v*v);
      yield;const canopyPoint=(u,v)=>new T.Vector3(x+u*(2.5-.12*(1-v*v)),height(u,v),z+reach(v)-v*.1*(1-u*u));
      yield;for(let j=0;j<6;j++){
        yield;const a=j/3-1,b=(j+1)/3-1;
        yield;const q=[canopyPoint(-1,a),canopyPoint(-1,b),canopyPoint(1,b),canopyPoint(1,a)];
        yield;shade.slab(q.map(v=>[v.x,v.z]),q.map(v=>v.y-.035),'Canopy pier awnings');
      }
    }
    // Keep the indexed PBR pair out of the flat-colour scenery bake.
    yield* pierShelters(group(dec),pier.h,finishShader,finishAsset?.existingProbe?.());
  }})();
  // Rounded strata, baked into the existing spatial cells. Offset each
  // course against the last one, with darker undercuts and wind-worn lips.
  function stratum(x,y,z,w,h,d,tone,seed,host=dec,drape=false){
    const pos=[],idx=[],n=h<1?7:10;
    const profile=h<1?[[0,.83],[.45,1],[1,.71]]:[[0,.72],[.19,.98],[.73,1],[.96,.84],[1,.59]];
    for(const [u,r] of profile){
      for(let j=0;j<n;j++){
        const a=j*2*Math.PI/n,xx=Math.cos(a),zz=-Math.sin(a);
        const k=r*(.9+.084*Math.cos(3*a+seed)+.05*Math.sin(5*a-seed+u));
        const dip=.14*xx*Math.sin(seed)+.08*zz*Math.cos(seed*.7);
        pos.push(w*(k*xx+.05*u*Math.sin(seed)),h*(u+dip*(.4+.6*u)),d*k*zz);
        const b=pos.length/3-1,c=j===n-1?b-j:b+1;
        if(b>=n)idx.push(b-n,c-n,b,b,c-n,c);
      }
    }
    // The low bank shelves follow the changing grade, not a flat bounding box.
    if(drape)for(let i=0;i<pos.length;i+=3)pos[i+1]+=gAt(x+pos[i],z+pos[i+2])-gAt(x,z);
    const lid=(profile.length-1)*n;
    for(let j=1;j<n-1;j++)idx.push(lid,lid+j,lid+j+1,0,j+1,j);
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals();
    const laid=part(host,geo,tone,x,y,z);
    if(((tone>>16)&255)>((tone>>8)&255))rockPart(laid,h>5?ROCK.high:ROCK.natural);
  }
  // North bend. The channel runs almost east here. The two banks carry
  // overlapping sandstone ledges, leaving an open throat over the loop.
  // Shelves and stacks touching the river arch, laid with it in one stone.
  const archStones=[];
  yield;yield* (function*(){if(CN.outcrop){
    yield;const fern=(x,y,z,host=dec)=>{
      for(let i=0;i<7;i++){
        const a=i*2.4,b=part(host,new T.OctahedronGeometry(1),[0x438948,0x78ac42,0x9cc944][i%3],x+.55*Math.cos(a),y+.24,z+.55*Math.sin(a));
        b.scale.set(1.05,.18,.32);b.rotation.order='YXZ';b.rotation.y=-a;b.rotation.z=.25+i*.07;
      }
    };
    // Bird's-nest fern for the seven north bend plants: strap fronds which rise,
    // arch and droop. Each is one four-triangle strip and its underside, the
    // same eight triangles as the old leaf. Roots follow the exposed stone lips.
    const bendFern=(x,y,z,[X,Y,Z,size])=>{
      for(let i=0;i<7;i++){
        const e=i/6,w=Math.sin(x*1.7+z*.9+i*2.3),a=i*2.4+.09*w,c=Math.cos(a),s=Math.sin(a);
        const reach=size*(1.45-.44*e+.06*w),curl=size*.12*Math.sin(i*1.9+w);
        const p=[],n=[],front=[0,1,2,1,3,2,2,3,4,3,5,4];
        // Along, across, height, slope, splay. Staggered edges give a slight
        // twist. The splayed normals round the blade about its midrib.
        for(const [t,u,h,m,v] of [
          [0,0,-.12,1.58+.58*e,0],
          [.46,.255-.045*e,.56+.25*e,.97+.55*e,.5],
          [.40,.035*e-.225,.58+.25*e,.97+.55*e,-.5],
          [.80,.15-.025*e,.62+.42*e,.72*e-.35,.5],
          [.72,.03*e-.19,.65+.40*e,.72*e-.35,-.5],
          [1,0,.36+.66*e,e-1.08,0]
        ]){
          const r=reach*t,b=size*u+curl*t*t,l=Math.hypot(m,reach,v);
          p.push(r*c-b*s,h,r*s+b*c);
          n.push((-m*c-v*s)/l,reach/l,(v*c-m*s)/l);
        }
        const geo=new T.BufferGeometry();
        geo.setAttribute('position',new T.Float32BufferAttribute(p.concat(p),3));
        geo.setAttribute('normal',new T.Float32BufferAttribute(n.concat(n.map(v=>-v)),3));
        geo.setIndex(front.concat(front.map(j=>j+6).reverse()));
        // Bucket by the original leaf centre, so all 49 keep their cells. The
        // bake measures its own bounds from the real vertices.
        const centre=new T.Vector3(x-X+.55*Math.cos(i*2.4),y-Y+.24,z-Z+.55*Math.sin(i*2.4));
        geo.boundingSphere=new T.Sphere(centre,centre.length()+2);
        part(dec,geo,[0x438948,0x78ac42,0x9cc944][i<3?0:i<5?1:2],X,Y,Z);
      }
    };
    yield;for(const b of CN.outcrop.slice(0,2)){
      yield;const x=b.x-O,z=b.z,k=Math.sign(z+105);
      yield;bendFern(x-2,28.65,z-k,[x-2,k<0?29.07:29.37,z-k,.91]);
    }
    yield;bendFern(147,29.7,-108,[147,30.20,-108,1]);
    // Taper into the banks independently so the two edges never mirror.
    yield;for(const [x,z,w,h,d] of [[138,-110,3,1.5,2],[141,-112,3,2.35,2.5],[149,-114,2,1.3,1.6],
      [141,-95,3,1.3,2],[151,-98,3.1,2.3,2.2],[155,-98,2.8,1.55,2.1],[159,-99,2,.9,1.5]]){
      yield;archStones.push([x,z,w,d,19.4,21+h*.9]);
      yield;if(h>1.4)bendFern(x,21+h*.83,z,x===138?[137.15,22.26,-108.85,.72]:
        x===141?[139.5,23.43,-108.95,.50]:x===151?[153,23.23,-98.1,.72]:[156.75,22.42,-98.7,.50]);
    }

    // x,z, half widths, exposed height, number of courses. The route
    // passes between the skyline and the lower shelves on the river.
    yield;const bluffs=[
      [133,-136,7,6,9,3],[143,-137,8,7,13,4],[153,-139,9,8,10,3],
      [164,-138,10,9,16,4],[174,-135,8,8,12,3],[185,-130,7,7,18,5],
      [189,-122,6.5,7.5,14,4],[192,-113,7,9,11,3],[198,-106,10,9,9,3],
      [198,-99,8,5,6,2]
    ];
    yield;const banks=[
      [133.75,-108.45,2.29,2.1,2,2],[136.65,-113,3.65,3.36,4.6,3],[141,-116.25,3.6,2.42,3.2,2],
      [148,-117,3.6,3.5,4.5,3],[150,-114,2.1,1.6,1.3,1],
      [160,-116,3.6,3.6,2.5,2],[165,-116.6,4.4,3.6,5.8,3],[170,-114,4.3,4,4.2,3],
      [174,-110,3.2,3.6,3.2,2],[177,-107,2.8,3.4,2.3,2],
      [179,-103,2,2.5,1.4,1],[181,-98,2.6,3.7,2.5,2],[182,-93,2.6,2.7,1.3,1],
      [132,-89,4,3,1.8,2],[137,-91,4,3.6,3.3,2],[142,-92,4,3,2.7,2],
      [149,-91,5.5,4.5,5.5,3],[155,-93,5.3,4,4.1,3],[160,-96,3.7,3.6,3.4,3],
      [162,-92,3,3.4,2.1,2],[158,-88,4,3.3,1.7,2],[155,-84,2.7,2.4,1,1]
    ];
    // Terraced sandstone under the upper path. The dry arch keeps the
    // soffit and footprint of the physics slices.
    yield;const R=CN.ridge;
    yield;if(R){
      yield;const portal=group(dec);
      yield;const colors=[0xa46042,0xc07c4e,0xdf965e,0xb9794e,0xe6a66b];
      yield;ridgeRock(g,R,gAt);
      yield;canopyPortal(portal,R);
      yield;bake(portal);
      // Long, overlapping beds link the existing bluffs. Lower shelves
      // stay behind the north-bank route and away from the waterline.
      yield;for(const [x,z,w,d,base,top,count] of [
        [146,-131.7,8.7,2.0,21.55,26.2,3],
        [156,-132.5,9,2.3,21.55,29.8,5],
        [167,-132.4,9.3,2.45,22,30.6,5],
        [176,-129.35,7.5,1.72,22,29.1,4],
        [185.35,-121.2,3.52,2.1,22,27.3,4],
        [189.6,-112,3.3,2.7,22,26.1,3],
        [193,-104,4.4,3.05,22,25.9,3],
        [199,-97,4.6,2.15,22,25.35,2],
        [206,-93.4,5.8,2.1,22,24.5,2],
      ]){
        yield;const host=x===189.6||x===193?oldTurn:dec;
        yield;const rise=(top-base)/count;
        yield;for(let i=0;i<count;i++){
          yield;const y=base+i*rise;
          yield;stratum(x+.22*Math.sin(i+x),y-.19,z-.18*i,w*(1-.035*i),rise+.32,d,colors[(i+1)%5],x*.114+i,host);
          yield;if(i<count-1)stratum(x,y+rise*.78,z-.18*i,w*.98,.21,d*.98,0x9b6546,x*.114+i,host);
        }
        yield;fern(x+.7,top-.05,z+.35,host);
      }
      yield;for(const [x,z,top] of [[150,-134,35.2],[160,-134,35.2],[170,-131.72,35.2],
        [177,-128.5,35.2],[184.5,-116.25,34]]){
        yield;stratum(x,top-.18,z,2.45,.73,1.36,0x738738,x*.41);
        yield;fern(x-.45,top+.44,z+.1);
        yield;fern(x+.9,top+.35,z-.38);
      }
      // Low stone buttresses are sunk into firm bank beneath the sloped
      // timber flights, where they are away from the main lower path.
      yield;const footingFallback=group(dec),footingFit=[];
      yield;footingFallback.name='Canopy ridge old stone fallback';
      yield;for(const s of [R.walk.segs[0],R.walk.segs.at(-1)]){
        yield;for(let u=3;u<s.L-2;u+=3.8){
          yield;const x=s.a[0]+s.ux*u,z=s.a[1]+s.uz*u,ground=gAt(x,z)-.22;
          yield;const top=s.spine(u)-.94;
          yield;if(top-ground<.7)continue;
          yield;footingFit.push([x,z,ground,top]);
          yield;const step=(top-ground)/3;
          yield;for(let i=0;i<3;i++)stratum(x,ground+i*step,z,1.18-i*.14,step+.10,.95-i*.14,colors[i+1],x+i,footingFallback);
        }
      }
      yield;bake(footingFallback,'Canopy ridge fallback stone only');
      yield;const expectedFootings=[[149.38194,-126.96162,22.28,23.95804],[153.11596,-127.66665,22.28,25.48946],[177.3641,-123.40385,22.28,25.68259],[179.47196,-120.24206,22.28,23.8216]];
      yield;if(footingFit.length===expectedFootings.length&&footingFit.every((f,i)=>f.every((v,j)=>Math.abs(v-expectedFootings[i][j])<.015)))
        parkAsset('CanopyRidgeFootings',kit=>{
          const parts=['RidgeWestFootings','RidgeEastFootings'].map(k=>kit.getObjectByName(k));
          if(parts.some(m=>!m?.isMesh||!m.geometry.attributes.color||!m.material.isMeshStandardMaterial))return;
          for(const m of parts){
            m.castShadow=m.receiveShadow=true;
            stoneSkin(m,ROCK.natural,'Canopy ridge · weathered sandstone footings',null,0,true);
          }
          kit.name='Canopy ridge · Blender sandstone stair footings';
          dec.add(kit);footingFallback.removeFromParent();
          footingFallback.traverse(o=>{if(o.isMesh)o.geometry.dispose()});
        },'0.501.0-dev');
      yield;for(const [x,z] of [[161.8,-118.1],[166,-118.35],[168.6,-118.2]]){
        yield;stratum(x,26.85,z,1.45,.35,1.07,0x858c3c,x);
        yield;fern(x,27.13,z);
      }
    }
    yield;canopyGarden(g,d,O,bluffs,westGrove.forest,archStones);yield;canopyDepth(g,d);yield;indexSmallFixed(g.getObjectByName("Sandstone · Canopy spill backing and lagoon shelves"));
    yield;trailStone(g,d);yield;indexSmallFixed(g.getObjectByName("Sandstone · Canopy linked arch · rock shelves only"));
    yield;yield* canopyRimSteps(g,d,westGrove.forest,oldTurn,dec);
    // The newly authored 156m south wall is one rigid opaque mesh. Keep
    // the full draw until exact shared-index cells are built in short slices.
    yield;const southWall=g.getObjectByName('Canopy Court south wall sandstone');
    yield;if(southWall?.geometry?.index?.count===156510)
      void staticSpatialBatchSliced(southWall,24,'Canopy south wall partition');
    yield;const rockTones=[0xbd8057,0xda9865,0xb97c5d,0xe6ab70,0xc6885e];
    yield;for(const stacks of [bluffs,banks])stacks.forEach(([x,z,w,d,h,n],i)=>{
      if(R&&stacks===banks&&x>=160&&x<=177&&z<-107){
        // Keep the planted lower bank, with room for the dry passage and its approaches.
        z=Math.max(z,-116.6);d=Math.min(d,1.65);h=Math.min(h,2.6);
      }
      // Old stacks stood taller than a robot on open turf, with no solid core.
      if(stacks===banks&&x>=179){
        for(const [dx,dz,r] of [[-.53,-.81,1.13],[.62,.57,.78],[-.64,1.02,.52]]){
          const u=x+dx,v=z+dz;
          stratum(u,gAt(u,v)-.225,v,r,.32,r*.71,0xab7550,u*.29+v,dec,true);
        }
        under.add('Fern',x,gAt(x,z)-.08,z,x*.57,1.14);
        return;
      }
      const skyline=stacks===bluffs,seed=x*.73+z;
      const joinsArch=!skyline&&(z<-107?x<157:z<-88.5&&x<161);
      if(joinsArch)archStones.push([x,z,w,d,19.8,21.4+h]);
      const base=skyline?17:20.1,step=(h+21.4-base)/n;
      if(skyline)stratum(x,1,z,w,18,d,0x827164,seed);
      if(!joinsArch)for(let j=0;j<n;j++){
        const y=base+j*step,f=1-.29*j/n,dx=.09*w*Math.sin(seed+j),dz=.07*d*Math.cos(seed+j);
        const tone=!j&&!skyline?0x897362:rockTones[(i+2*j)%5];
        stratum(x+dx,y-.34,z+dz,w*f,step+.46,d*f,tone,seed+j);
        if(j<n-1)stratum(x+dx,y+.8*step,z+dz,w*f*.96,.27+step*.17,d*f*.96,0x796452,seed+j);
      }
      // The last bluff faces the boardwalk stairs. Break up its flat upper course.
      if(skyline&&x===198&&z===-99)turnAdded=turnRock(dec,dec.children.at(-1));
      if(i%3!==1){
        const top=21.4+h;
        stratum(x,top-.24,z,w*.68,.54,d*.64,i%2?0x749435:0x588138,seed);
        fern(x,top+.12,z);
        if(i%2===0){
          for(let j=0;j<3;j++){
            const size=(skyline?1.65:.74)*(1-.18*j);
            const tuft=part(dec,new T.IcosahedronGeometry(1),[0x377a43,0x66a537,0xa4c942][j],
              x+(j-1)*size,top+size*.52,z+.65*size);
            tuft.scale.set(size*1.34,size*.92,size);
          }
        }
        if(!skyline&&i%2===0)for(let k=0;k<3;k++){
          const flower=part(dec,new T.IcosahedronGeometry(.19),k===1?0xffd463:0xff7653,x+.46*k-.38,top+.83+.18*Math.sin(k*3.8),z+.91);
          flower.scale.y=.78;
        }
      }
    });
  }})();
  yield;if(CN.outcrop){yield;yield* archRock(g,archStones,gAt)}
  yield;const oldTurnBake=bake(oldTurn,'Original RidgeTurn');
  yield;if(ridgeSegments.some(r=>r.a[0]===188&&r.b[1]===-118))parkAsset('RidgeTurn',model=>{
    const stone=model.getObjectByName('RidgeTurn'),sprigs=model.getObjectByName('Leaves');
    if(!stone?.geometry?.attributes.color||!stone.geometry.attributes.normal||
       !sprigs?.geometry?.attributes.color)return;
    stoneSkin(stone,ROCK.natural,'RidgeTurn',undefined,0,true);
    stone.castShadow=sprigs.castShadow=false;
    enableSunCaster(stone,4112);enableSunCaster(sprigs,2272);
    live.add(model);
    retireBakedFallback(oldTurn,oldTurnBake);
  },'join-a');
  // The north arch spring runs west over two sandstone courses. Keep the
  // whole ribbon in one mesh so overheadWater samples the visible fall.
  yield;const archSpring=(()=>{
    const tex=document.createElement('canvas');tex.width=128;tex.height=256;
    const ctx=tex.getContext('2d');
    let seed=115;
    const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
    for(let x=0;x<128;x++){
      const edge=Math.min(1,x/16,(127-x)/16),strand=(.66+.33*Math.cos(x*.28))*(x>76&&x<85?.16:1);
      ctx.globalAlpha=edge*strand*(.22+.46*rnd());
      ctx.fillStyle=x%4?'#78dfea':'#cffaff';ctx.fillRect(x,0,1,256);
      for(let k=0;k<6;k++){
        const y=rnd()*256,h=3+26*rnd();
        ctx.globalAlpha=edge*strand*rnd()*.82;ctx.fillStyle='#efffff';
        for(const v of [y,y-256])ctx.fillRect(x,v,1.6,h);
      }
    }
    const flow=new T.CanvasTexture(tex);flow.colorSpace=T.SRGBColorSpace;flow.wrapT=T.RepeatWrapping;
    // Cross sections from the cap seam to the lower lip, fitted to archRock.
    // Centre XYZ, then the offset to the south edge of each sloping bed.
    const beds=[
      [145.00,29.82,-101.60,.06,-.04,.38],
      [144.91,30.025,-101.59,.09,-.05,.53],
      [144.67,30.015,-101.55,.21,-.06,.67],
      [144.42,29.98,-101.52,.29,-.07,.74],
      [144.14,29.88,-101.49,.32,-.08,.77],
      [143.94,29.71,-101.45,.32,-.08,.78],
      [143.79,29.42,-101.41,.31,-.10,.79],
      [143.69,29.12,-101.37,.30,-.13,.81],
      [143.51,29.06,-101.34,.29,-.16,.84],
      [143.27,29.05,-101.31,.25,-.17,.86],
      [143.04,29.03,-101.28,.21,-.17,.88]
    ];
    const x=140.95,z=-100.32,y=LVv.water,cols=6,steps=16,lip=beds.length-1;
    const sheet=new T.PlaneGeometry(1,1,cols,lip+steps),{position,uv}=sheet.attributes;
    for(let j=0;j<=cols;j++){
      const u=2*j/cols-1,northRise=.09*Math.max(0,-u-.65);
      for(let k=0;k<=lip;k++){
        const i=k*(cols+1)+j,[a,b,c,dx,dy,dz]=beds[k];
        position.setXYZ(i,a+u*dx,b+u*dy+northRise,c+u*dz);
        uv.setY(i,1+(lip-k)*.05);
      }
      // Constant time intervals give the falling strands a parabolic arc.
      const start=lip*(cols+1)+j;
      for(let k=1;k<=steps;k++){
        const t=k/steps,i=start+k*(cols+1),r=.07*Math.sin(11*u+4*t)*t;
        position.setXYZ(i,T.MathUtils.lerp(position.getX(start),x+.29*u,t)+r,
          T.MathUtils.lerp(position.getY(start),y-.09,t*t),
          T.MathUtils.lerp(position.getZ(start),z+1.04*u,t)+r*.5);
        uv.setY(i,1-t);
      }
    }
    const mat=new T.MeshBasicMaterial({map:flow,side:T.DoubleSide,transparent:true,depthWrite:false});
    mat.forceSinglePass=true;
    const veil=new T.Mesh(sheet,mat);veil.name='Canopy arch spring';
    const spray=new T.InstancedMesh(new T.SphereGeometry(1,6,4),new T.MeshBasicMaterial({color:0xffffff}),22);
    const axis=new T.Object3D(),ice=new T.Color(0xdffaff),blue=new T.Color(0x87e6ef);
    spray.boundingSphere=new T.Sphere(new T.Vector3(x,y,z),2);
    spray.instanceMatrix.setUsage(T.DynamicDrawUsage);
    for(let i=0;i<22;i++)spray.setColorAt(i,i%3?ice:blue);
    live.add(veil,spray);
    return t=>{
      veil.visible=spray.visible=CN.fill>=1;
      if(!veil.visible)return;
      flow.offset.y=t*.86%1;
      for(let i=0;i<22;i++){
        const a=i*2.4,f=(t*1.85+i*.618)%1;
        if(i<8){
          const r=.33+.065*Math.sin(7*t+a),u=(i-3.5)*.21;
          axis.position.set(x+u*.28+.15*Math.cos(a),y+.038,z+u);axis.scale.set(r,.12,r);
        }else{
          const r=.054*(1-.6*f);
          axis.position.set(x+Math.cos(a)*f,y+.07+f*(1-f)*(1.2+i*.092),z+Math.sin(a)*f);
          axis.scale.set(r,1.7*r,r);
        }
        axis.updateMatrix();spray.setMatrixAt(i,axis.matrix);
      }
      spray.instanceMatrix.needsUpdate=true;
    };
  })();
  // Planting: trees, palms, flowering shrubs and bank boulders scattered on dry land, clear of walkways, pads,
  // the culvert boss clearance and the spillway banks. Deterministic so every host renders the same court.
  yield;yield* (function*(){{
    yield;const P=GM.plateau,spanPts=Object.values(CN.spans).flatMap(sp=>sp.segs.flatMap(s=>Array.from({length:Math.ceil(s.L/1.5)+1},(_,i)=>{const u=Math.min(s.L,i*1.5);return [s.a[0]+s.ux*u,s.a[1]+s.uz*u]})));
    yield;const hedgeSpacing=CN.hedges.map(h=>h.reserve||h);
    yield;const clear=(x,z,r,river=false)=>!(x>70&&x<94&&z>-39&&z<-12&&!(river&&x>=89&&z<=-29))&&spanPts.every(([a,b])=>Math.hypot(a-x,b-z)>r)&&!GM.pads.some(p=>x>p.x0-2&&x<p.x1+2&&z>p.z0-2&&z<p.z1+2)&&Math.hypot(x-(CN.boss.x-O),z-CN.boss.z)>CN.boss.r+1&&
      !nearRoute(x,z,r+1)&&!(x<62&&z>-56)&&!(x<80&&z>-22)&&hedgeSpacing.every(h=>Math.abs(x-h.x+O)>h.w/2+1.5||Math.abs(z-h.z)>h.d/2+1.5);
    yield;let seed=7;yield;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
    // Follow the actual meander. Leave windows at the bridges, the rock
    // lookout and the spill. Low planting occupies the strip below the trees.
    yield;const trees=[],beds=[],flight=d.orange.next.track.filter(p=>p.x-O>34);
    yield;const space=(x,z,r)=>GM.onPlateau(x,z)&&!GM.wet(x,z)&&clear(x,z,r,true)&&
      !(x>126&&x<189&&z< -82)&&!(x<80&&z> -31)&&
      !(x>112&&x<125&&z< -97)&&!(x>181&&z> -80)&&
      !(x>90&&z> -16)&&!lookout(x,z);
    yield;const crown=new T.SphereGeometry(1,8,5),bud=new T.IcosahedronGeometry(1);
    function puff(x,y,z,w,h,d,c,small=false){
      const m=part(dec,small?bud:crown,c,x,y,z);
      m.scale.set(w,h,d);m.rotation.y=x*.71+z;
    }
    function stem(x,y,z,dx,dy,dz,r){
      const v=new T.Vector3(dx,dy,dz);
      const m=part(dec,new T.CylinderGeometry(.69*r,r,v.length(),7),0x895638,x+dx/2,y+dy/2,z+dz/2);
      m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());
    }
    // Folded blades: a raised midrib and an arch that dips towards the tip.
    // Front and reverse faces share the existing solid-colour terrain bake.
    function leaf(x,y,z,a,len,w,rise,drop,c){
      const pos=[],idx=[];
      for(let j=0;j<=4;j++){
        const t=j/4,b=w*[.04,.78,1,.64,.018][j];
        for(const sign of [-1,0,1])pos.push(t*len,rise*t-drop*t*t-(sign?b*.44:0),b*sign);
        if(j)for(let k=0;k<2;k++){const i=(j-1)*3+k;idx.push(i,i+1,i+3,i+1,i+4,i+3)}
      }
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(idx.concat(idx.slice().reverse()));
      const flat=geo.toNonIndexed();flat.computeVertexNormals();
      part(dec,flat,c,x,y,z).rotation.y=-a;
    }
    yield;const greens=[0x126947,0x248842,0x53aa35,0x94c938];
    // Preserve the original seeded spacing, even for displaced plants.
    yield;const nearScreen=(x,z)=>CN.hydro.intake.covers(x,z,1.55);
    yield;const onPier=(x,z)=>x>87&&x<119&&z< -17&&z> -47&&CN.pier.contains(O+x,z);
    yield;const displaced=(x,z,start)=>{
      if(!onPier(x,z)&&!nearScreen(x,z))return false;
      for(const o of dec.children.slice(start))o.removeFromParent();
      return true;
    };
    yield;const inWall=(x,z)=>CN.outlets?.some(o=>o.headwall?.contains(O+x,z));
    function plantTree(x,z,palm,s){
      if(!space(x,z,2.55)||trees.some(([u,v])=>Math.hypot(u-x,v-z)<4.6)||
        flight.some(p=>Math.hypot(p.x-O-x,p.z-z)<8))return;
      const y=gAt(x,z)-.32;if(y<LVv.ground-.4)return;
      trees.push([x,z]);
      const a=rnd()*6.28;
      if(!inWall(x,z))treeAt(x,y,z,palm,s,a);
    }
    yield;const oldTrees=[],oldBeds=[];
    function treeAt(x,y,z,palm,s,a){
      oldTrees.push([x,z]);
      const start=dec.children.length;
      treeShape(x,y,z,palm,s,a);
      if(!displaced(x,z,start))westGrove.tree(start,x,y,z,palm,s,a);
    }
    function treeShape(x,y,z,palm,s,a){
      const dx=Math.cos(a)*s,dz=Math.sin(a)*s;
      if(palm){
        const h=7.4*s;
        stem(x,y,z,dx*.27,h*.54,dz*.27,.32*s);
        stem(x+dx*.27,y+h*.53,z+dz*.27,dx*.73,h*.47,dz*.73,.235*s);
        for(let i=0;i<11;i++){
          const high=i>=7;
          leaf(x+dx,y+h,z+dz,a+i*2.4,(high?2.42:3.4)*s,.59*s,(high?3.6:2.45)*s,(high?2.45:3.75)*s,greens[(high?2:0)+i%2]);
        }
        puff(x+dx,y+h-.1,z+dz,.54*s,.48*s,.54*s,0x739027,true);
      }else{
        stem(x,y,z,dx*.5,4.68*s,dz*.5,.49*s);
        puff(x+dx*.52,y+4.88*s,z+dz*.52,1.92*s,1.12*s,1.86*s,0x267842);
        for(let k=0;k<3;k++){
          const u=a+k*2.09,spread=1.8+.53*Math.cos(x+u),b=Math.cos(u)*spread*s,e=Math.sin(u)*spread*s;
          stem(x+dx*.38,y+3*s,z+dz*.38,b,2.05*s,e,.265*s);
          const xx=x+dx*.38+b,zz=z+dz*.38+e,yy=y+(4.91+.58*k+.38*Math.sin(z+k))*s;
          puff(xx,yy,zz,2.66*s,1.36*s,2.26*s,greens[k]);
          puff(xx+.32*s,yy+.74*s,zz-.35*s,2.09*s,1.09*s,1.83*s,greens[k+1]);
          puff(xx+1.07*b,yy-.21*s,zz+.94*e,1.35*s,.87*s,1.42*s,greens[k+1]);
        }
        puff(x,y+6.85*s,z,2.6*s,1.38*s,2.4*s,0x70b938);
        puff(x-.77*s,y+7.38*s,z+.5*s,1.61*s,.99*s,1.62*s,0x9dca39);
      }
    }
    function plantBed(x,z,s){
      if(!space(x,z,1.45)||beds.some(([u,v])=>Math.hypot(u-x,v-z)<2.7))return;
      const y=gAt(x,z);if(y<LVv.water+.22)return;
      beds.push([x,z]);
      // On the opposite bank keep the new Stone approach visible from
      // the chase camera. Retain the seeded bed and its neighbours.
      const approach=x>160&&x<168&&z< -34&&z> -39;
      garden(x,y,z,approach?s*.27:s,null,true);
    }
    function garden(x,y,z,s,blossom,bank=false){
      const start=dec.children.length;
      const bed=gardenShape(x,y,z,s,blossom);
      if(displaced(x,z,start))return;
      westGrove.bed(start,x,y,z,s);
      // Kit fallbacks retain their original meshes and flower counts. Only
      // the permanent scenery gets the sculpted, vertex-coloured form.
      if(!bank&&dec.children.length>start){
        dec.remove(...dec.children.slice(start));
        const geo=waveShrub({...bed,yaw:x*.71+z,yaw2:(x+.83*s)*.71+z+.25*s,close:x>=71&&z>0&&z<2});
        part(dec,geo,0x216c42,x,y,z).scale.setScalar(s);
      }
      // Consume the original seed before isolating the unclaimed bank rosettes.
      if(bank&&dec.children.length>start){
        const flower=dec.children.length-start>20;
        under.hold(dec,start);
        under.add(flower?(Math.sin(x+z)>0?'Lily':'Firebird'):'Fanleaf',x,y-.035,z,x-z,s,s,s,'shore');
      }
    }
    function gardenShape(x,y,z,s,blossom){
      const a=rnd()*6.28;
      const lush=Math.cos(x*.41+z*.39)>.05;
      if(!lush)for(let j=0;j<5;j++){
        const b=a+1.257*j;
        leaf(x,y+.23*s,z,b,1.46*s,.32*s,1.94*s,1.69*s,greens[j%3]);
      }
      puff(x,y+.21*s,z,1.55*s,(lush?.74:.43)*s,1.14*s,0x216c42);
      if(lush)puff(x+.83*s,y+.45*s,z+.25*s,1.07*s,.77*s,.94*s,0x58a238);
      for(let i=0;i<7;i++)leaf(x,y+.34*s,z,a+i*2.4,(i%2?1.65:1.15)*s,(lush?.43:.21)*s,(2.15+.59*(i%3))*s,1.63*s,greens[1+i%3]);
      const bed={a,lush,heights:[]};
      if(blossom||rnd()<.47){
        const c=blossom||(rnd()<.5?0xf84956:0xff8c17);
        bed.bloom=c;
        for(let i=0;i<4;i++){
          const u=a+i*1.8,xx=x+.69*s*Math.cos(u),zz=z+.69*s*Math.sin(u),yy=y+(1.11+.47*rnd())*s;
          bed.heights.push((yy-y)/s);
          puff(xx,yy-.3*s,zz,.12*s,.56*s,.12*s,0x589029,true);
          for(let j=0;j<3;j++){
            const petal=u+2.094*j;
            puff(xx+.2*s*Math.sin(petal),yy+.07*s,zz+.2*s*Math.cos(petal),.205*s,.27*s,.21*s,c,true);
          }
          puff(xx,yy+.24*s,zz,.18*s,.19*s,.17*s,0xffcf36,true);
        }
      }
      return bed;
    }
    // Stagger both banks so successive views alternate between shade and open water.
    yield;const loop=GM.loop;
    // Preserve the placement and random sequence. Isolate this tree from the
    // static garden bake so the original can stay visible until the GLB loads.
    yield;const firstPart=dec.children.length,scale=1.36;
    yield;plantTree(90.5,-30.5,false,scale);
    yield;if(dec.children.length>firstPart){
      yield;const fallback=group(live);
      yield;fallback.add(...dec.children.slice(firstPart));
      yield;const original=bake(fallback);
      yield;parkAsset('RainTree',tree=>{
        tree.traverse(m=>{
          if(!m.isMesh)return;
          m.castShadow=true;
          if(m.material.name!=='Rain tree | folded sprays')return;
          // Warm transmission on thin leaves only. Use the actual sun in
          // view space, retaining dark creases.
          m.material.customProgramCacheKey=()=>'pier-leaf';
          m.material.onBeforeCompile=shader=>{
            shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
              #if NUM_DIR_LIGHTS > 0
                float through=max(0.0,-dot(normal,directionalLights[0].direction));
                outgoingLight+=diffuseColor.rgb*vec3(.36,.27,.075)*through;
              #endif
              #include <opaque_fragment>`);
          };
        });
        tree.position.set(90.5,gAt(90.5,-30.5)-.32,-30.5);
        tree.scale.setScalar(scale);
        live.add(tree);
        westGrove.extendRain(tree);
        fallback.removeFromParent();
        original.geometry.dispose();original.material.dispose();
      },'0.282.0-dev');
    }
    yield;plantBed(90,-29.2,1);
    yield;plantBed(88.5,-36,1.13);
    yield;for(const side of [-1,1])for(let i=0;i<loop.length;i++){
      const [x,z]=loop[i],[u,v]=loop[(i+1)%loop.length],l=Math.hypot(u-x,v-z);
      const nx=(z-v)*side/l,nz=(u-x)*side/l;
      const r=7.9+2.4*rnd();
      if(i%2===0)plantTree(x+nx*r,z+nz*r,rnd()<.46,.88+.55*rnd());
      const edge=6.94+1.25*rnd();
      if(Math.cos(i*.46+side)>-.86)plantBed(x+nx*edge,z+nz*edge,.69+.63*rnd());
    }
    yield;for(let i=0;i<550&&trees.length<100;i++){
      yield;const x=P.x0+3+rnd()*(P.x1-P.x0-6),z=P.z0+3+rnd()*(P.z1-P.z0-6);
      yield;if(GM.loop.some(([u,v])=>Math.hypot(u-x,v-z)<19))plantTree(x,z,rnd()<.36,.78+.6*rnd());
    }
    // Frame the spill from below. Work outward from the two dry ends
    // of the curved lip, keeping the central curtain and ring grate open.
    yield;seed=125;
    yield;const coralBloom=0xff4b39,sunBloom=0xffa318,vineLeaf=new T.OctahedronGeometry(1);
    function trailing(x,y,z,nx,nz,length){
      const tx=nz,tz=-nx,small=length<2;
      for(let j=-2;j<=2;j++){
        const reach=length*(.44+.56*rnd()),offset=j*(small?.28:.44);
        const n=Math.ceil(reach/(small?.28:.39)),a=rnd()*6;
        for(let k=0;k<n;k++){
          const f=k/n,side=offset+.18*Math.sin(a+f*6),size=(small?.29:.49)*(1-.56*f);
          const u=x+tx*side+nx*(.22+.12*Math.cos(f*5)),v=z+tz*side+nz*(.22+.12*Math.cos(f*5));
          const c=greens[(j+3)%2+(f>.7?1:0)],dir=k%2?1:-1;
          puff(u,y-f*reach,v,size*.79,size*1.48,size*.79,c,true);
          const blade=part(dec,vineLeaf,greens[j%2?2:3],u+tx*dir*size*.68+nx*.22,y-f*reach-.14,v+tz*dir*size*.68+nz*.22);
          blade.rotation.set(0,Math.atan2(-tz,tx),dir*.85,'YXZ');
          blade.scale.set(size*.81,size*1.48,size*.43);
        }
      }
    }
    // One authored vine beside the service wall. Tapered runners root back in
    // the lip soil and carry folded, drooping leaves in alternating pairs.
    // Same seed draws as trailing(), so every later plant stays put.
    yield;const vineBlade=(()=>{
      const rows=[[.2,.21,.09],[.48,.27,.17],[.78,.145,.13]],pos=[0,0,0],idx=[];
      for(const [t,w,z] of rows)pos.push(-w,-t+.035,z-.07,0,-t,z,w,-t+.035,z-.07);
      pos.push(0,-1,-.03);
      idx.push(0,1,2,0,2,3);
      for(const i of [1,4])idx.push(i,i+3,i+4,i,i+4,i+1,i+1,i+4,i+5,i+1,i+5,i+2);
      idx.push(7,10,8,8,10,9);
      const front=new T.BufferGeometry();
      front.setAttribute('position',new T.Float32BufferAttribute(pos,3));front.setIndex(idx);front.computeVertexNormals();
      const nor=[...front.attributes.normal.array],n=pos.length/3,geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute([...pos,...pos],3));
      geo.setAttribute('normal',new T.Float32BufferAttribute([...nor,...nor.map(v=>-v)],3));
      geo.setIndex([...idx,...idx.map(i=>i+n).reverse()]);
      return geo;
    })();
    function rootedVine(x,y,z,nx,nz,length){
      const tx=nz,tz=-nx,yaw=Math.atan2(nx,nz);
      for(let j=-2;j<=2;j++){
        const reach=length*(.44+.56*rnd()),a=rnd()*6,n=Math.ceil(reach/.45);
        const at=f=>{
          const root=Math.max(0,1-f*reach/.6),side=j*.44*(1-.3*root)+.18*Math.sin(a+f*6);
          const out=.2+.1*Math.cos(f*5)-.75*root*root;
          return [x+tx*side+nx*out,y-f*reach+.1*root,z+tz*side+nz*out];
        };
        const pos=[],idx=[];
        for(let k=0;k<=n;k++){
          const p=at(k/n*.97),r=.062*(1-.72*k/n);
          for(let q=0;q<3;q++){
            const u=q*Math.PI*2/3,c=r*Math.sin(u),d=r*Math.cos(u);
            pos.push(p[0]+tx*c+nx*d,p[1],p[2]+tz*c+nz*d);
            if(k){const i=k*3+q,m=k*3+(q+1)%3;idx.push(i-3,i,m,i-3,m,m-3)}
          }
        }
        const runner=new T.BufferGeometry();
        runner.setAttribute('position',new T.Float32BufferAttribute(pos,3));runner.setIndex(idx);runner.computeVertexNormals();
        part(dec,runner,0x5f6b2c);
        for(let k=0;k<n;k++)for(const dir of [-1,1]){
          const f=Math.min(.97,(k+.3+dir*.2)/n),w=Math.sin(a+k*2.4+dir),p=at(f);
          const size=(1.02-.52*f)*(1+.13*w);
          const m=part(dec,vineBlade,greens[f>.72?2+(k+j&1):dir*w>.35?2:dir>0?1:(k+j)%3?1:0],...p);
          m.rotation.set(-.24-.16*w,yaw+dir*.3,dir*(.62+.24*w),'YXZ');
          m.scale.set(size*1.06,size,size);
        }
      }
    }
    // Right of the waterfall, above the sandstone cheek.
    yield;const waveVine=waveIvy({part,dec,greens,rnd});
    yield;for(const [index,shift,length,scale,bloom] of [
      [0,.5,6.8,1.16,sunBloom],[0,.65,3.8,1,0],[0,.83,7.2,1.22,coralBloom],
      [1,.31,5.1,.92,sunBloom],[11,.63,6.5,1.05,coralBloom],[12,.56,4.2,1.13,0],
      [13,.24,7.5,1.25,sunBloom],[13,.72,5.2,.95,0],[14,.09,3.1,1.04,coralBloom],
      [14,.29,5.9,1.21,0],[14,.51,3.4,.92,sunBloom],[14,.69,3.1,.81,0]
    ]){
      yield;const [a,b]=d.recess.rim.slice(index,index+2),L=Math.hypot(b[0]-a[0],b[1]-a[1]);
      yield;const nx=(a[1]-b[1])/L,nz=(b[0]-a[0])/L;
      yield;const x=a[0]+(b[0]-a[0])*shift,z=a[1]+(b[1]-a[1])*shift;
      yield;const top=GM.onPlateau(x-nx*.68,z-nz*.68)?Math.max(20,gAt(x-nx*.68,z-nz*.68)):20;
      // Only the four upper beds along the fan stair rail. Keep the seam
      // gardens below, the other bank and the seeded hanging strands intact.
      yield;const snug=index>11?.5:1;
      yield;const hang=index===11?rootedVine:index>11?waveVine:trailing;
      if(index>=2){
        yield;puff(x,top-.57,z,1.38*scale,1.1,1.26*scale,0x556442);
        yield;const apron=waveShrub({a:x*.71+z,skirt:snug});
        yield;part(dec,apron,0x1c693c,x+nx*.47,top-.84*snug,z+nz*.47)
          .scale.set(1.54*scale*snug,1.86*snug,1.43*scale*snug);
      }
      yield;hang(x+nx*.81,top,z+nz*.81,nx,nz,length);
      yield;if(index<2)waveOverlook(dec,gAt,x,top,z,nx,nz).crown(scale,bloom,rnd);
      else garden(x,top-.05,z,scale,bloom);
      // Smaller clumps along the damp seams read from below the catwalk.
      yield;if(length>4){
        yield;const bx=x+nx*.77,bz=z+nz*.77,by=top-2.3-length*.42;
        yield;puff(bx,by-.26,bz,1.41*snug,.96*snug,1.25*snug,0x536148,true);
        yield;puff(bx+.5*nz,by-.79,bz-.5*nx,1.08*snug,.72*snug,snug,0x405337,true);
        yield;garden(bx+nx*.4,by,bz+nz*.4,.86,bloom||coralBloom);
        yield;hang(bx+nx*.76,by,bz+nz*.76,nx,nz,length>6?4.7:2.6);
      }
    }
    // Rooted on the narrow downstream bank and the land behind the sails.
    yield;for(const [x,z,palm,s,a] of [[71,2,1,1.05,.3],[75,1.9,0,1.17,2.9],[81,1.35,1,1.27,4],
        [85,.94,0,1,4.6],[91,-23,1,1.16,.6],[87,-34,0,1.34,1.6],[75,-36,1,1.15,2.2]]){
      yield;treeAt(x,gAt(x,z)-.3,z,palm,s,a);
    }
    const spillStart=dec.children.length;
    yield;for(const [x,z] of [[71.7,1.7],[74,1.5],[78,1.6],[82,1.3],[86,.75],[75,-36],[87,-34],[90,-24],[91,-21]])
      {yield;garden(x,gAt(x,z),z,1.12)}
    // The four pier sites transfer to Grove. Only the five surviving
    // downstream beds stay in this bake.
    for(const o of dec.children.slice(spillStart))if(o.position.z>0)o.userData.spillPlant=true;
    // Backdrop only. Follow the outside of the Works corridor and the
    // terrace setback. The narrow northern toe sits on the pool retaining
    // wall. Keep the passage clear below the overlying rock courses.
    yield;seed=127;
    yield;const shoulder=[
      // x, z, root, radii, crest, crown scale
      [71,6.6,17,4.6,3.2,30,1.16],[64,10.8,16,3.9,3.7,33,1.08],
      [59,15,16,5.3,4.35,31,.93],[65,21,27.8,3.2,6.7,34,1.15],
      [63,28,27.2,4.4,5.4,33,0],[62,35,27.4,3.7,4.1,33,1.05],
      [62,40,27.3,4,4.2,32,0],[62,47,27.6,4,6.1,33,.97],
      [61,54,27.2,6,6.7,32,0],[57,65,21,5.5,7.8,32,1.08],
      [48,73,13,6.4,6.7,32,0],[38,80,13,7,6.4,34,1.06]
    ];
    // A buttress returning into the radial market wall. Its foot sits on
    // the raised Works reveal, away from both the walk and the portal.
    yield;stratum(54.6,20.15,17.8,2.88,5.1,2.42,0xa97955,.56);
    yield;stratum(54.6,24.45,17.8,3.04,3.74,2.52,0xce9265,1.47);
    function lowCrown(x,y,z,w,h,d,c){
      puff(x,y,z,w,h,d,c);
      nursery.shrub(dec,x,y,z,w,h,d);
    }
    yield;shoulder.forEach(([x,z,y,w,d,top,size],i)=>{
      const mid=Math.max(y+1.5,top-4.4),a=i*2.37;
      stratum(x,y,z,w,mid-y+.6,d,i%2?0x986745:0xa87957,a);
      stratum(x,mid-.45,z,w*.96,top-mid+.6,d*.98,i%3?0xd8985d:0xe6ae70,a+1);
      stratum(x,top-.48,z,w*.82,.85,d*.75,i%2?0x569031:0x709936,a);
      const crownStart=dec.children.length;
      if(size)treeAt(x,top-.64,z,false,size,a);
      else treeAt(x,top-.64,z,true,.82,a);
      nursery.orchard(dec,crownStart,x,top-.64,z,size,a);
      for(let k=-1;k<=1;k++){
        const u=x-w*.41+k*.77,v=z+k*d*.44;
        lowCrown(u,top-.24,v,2.34,1.5+.44*Math.sin(a+k),2.45,greens[1+(i+k+1)%3]);
      }
    });
    // The two narrow returns join the shaded benches to the rock bank.
    yield;for(const [a,r] of [[14.5,54],[14.5,58],[14.5,61],[29.4,66],[29.4,69]]){
      yield;const c=Math.cos(a*Math.PI/180),n=Math.sin(a*Math.PI/180),x=r*c,z=8+r*n;
      yield;lowCrown(x,28,z,2.6,1.24,1.86,0x478c36);
      yield;garden(x,28.39,z,1.1,r%2?coralBloom:sunBloom);
      yield;trailing(x-n,28,z+c,-n,c,3.3);
    }
    // Break up the straight retaining lip with hanging, shallow-rooted beds.
    yield;for(const [degrees,r] of [[16,64],[22,64],[27,64],[31,71],[43,71],[47,71],[61,71],[65,71]]){
      yield;const a=degrees*Math.PI/180,c=Math.cos(a),n=Math.sin(a),x=r*c,z=8+r*n;
      yield;lowCrown(x+c,28,z+n,3.3,1.46,3.2,0x32753b);
      yield;lowCrown(x+2*c-2*n,28.7,z+2*n+2*c,2.65,1.54,2.38,0x6eaf35);
      yield;garden(x,28.55,z,1.23,degrees%3?sunBloom:coralBloom);
      yield;if(degrees%2||degrees===22||degrees===48)trailing(x,28.3,z,-c,-n,3.4+1.4*Math.cos(degrees));
    }
    // Retain the established scatter outside the river corridor, including
    // the rocky lookout and lagoon. Consume the original seed in order.
    yield;seed=7;
    yield;const retain=(x,z)=>!space(x,z,1.45)||!loop.some(([u,v])=>Math.hypot(u-x,v-z)<19);
    yield;let count=0;
    yield;for(let k=0;k<900&&count<70;k++){
      yield;const x=P.x0+2+rnd()*(P.x1-P.x0-4),z=P.z0+2+rnd()*(P.z1-P.z0-4),h=gAt(x,z);
      yield;if(!GM.onPlateau(x,z)||h<LVv.ground+.05||!clear(x,z,2.8))continue;
      yield;count++;
      yield;const start=dec.children.length;
      yield;if(rnd()<.3){
        yield;if(!retain(x,z)||inWall(x,z))continue;
        yield;rod(dec,0x9c7a4c,x,h+3,z,.22,6,.3);
        yield;for(let a=0;a<6;a++){
          yield;const m=part(dec,crown,0x4fa046,x+Math.cos(a)*1.3,h+6,z+Math.sin(a)*1.3);
          yield;m.scale.set(1.9,.3,.7);yield;m.rotation.y=-a;
        }
        yield;if(!displaced(x,z,start))westGrove.tree(start,x,h-.16,z,true,.77,x+z);yield;oldTrees.push([x,z]);
      }else{
        yield;const s=.8+rnd()*.7,c=rnd()<.5?0x4f9d49:0x3f8f43,pink=rnd()<.3;
        yield;if(!retain(x,z)||inWall(x,z))continue;
        // Move the fallback and the kit together. Preserve the seeded exclusions.
        yield;const fig=inlet.figs.find(t=>Math.hypot(t.seedX-x,t.seedZ-z)<.03);
        yield;const u=fig?.x??x,v=fig?.z??z,y=fig?.y??h;
        yield;rod(dec,0x8a6a3e,u,y+1.8*s,v,.28*s,3.6*s);
        yield;puff(u,y+4.6*s,v,2.4*s,1.6*s,2.4*s,c);
        yield;puff(u+.6,y+5.5*s,v-.4,1.6*s,1.1*s,1.6*s,0x5fae52);
        yield;if(pink)puff(u+1.2,y+4.4*s,v+.6,.6,.45,.6,0xf26f8a);
        yield;if(!displaced(x,z,start))westGrove.tree(start,u,y-.16,v,false,fig?.size??.81*s,fig?.angle??x+z);yield;oldTrees.push([x,z]);
      }
    }
    yield;for(let k=0;k<700;k++){
      yield;const x=P.x0+1+rnd()*(P.x1-P.x0-2),z=P.z0+1+rnd()*(P.z1-P.z0-2);yield;if(!GM.onPlateau(x,z))continue;
      yield;const h=gAt(x,z);
      yield;if(h>LVv.water+.1&&h<LVv.ground-.05&&rnd()<.25&&clear(x,z,1.8)){
        yield;const s=.5+rnd()*.7;yield;if(!nearScreen(x,z))puff(x,h,z,1.4*s,.8*s,1.1*s,0x8f927a);
      }else if(h>=LVv.ground+.1&&rnd()<.12&&clear(x,z,1.6)&&retain(x,z)){
        const start=dec.children.length;
        puff(x,h+.4,z,1.2,.7,1.2,[0x58ad4c,0x4f9d49,0x6abf5a][k%3]);
        if(k%4===0)for(let f=0;f<3;f++)puff(x+Math.cos(f*2)*.7,h+.9,z+Math.sin(f*2)*.7,.25,.25,.25,[0xf26f8a,0xffb03a,0xe8414f][f]);
        if(displaced(x,z,start)){oldBeds.push([x,z]);continue}
        westGrove.bed(start,x,h,z,.94);
        // v0.429: a lump the Grove kit did not claim becomes an Understory shrub at the same anchor.
        if(dec.children.length>start){
          under.hold(dec,start);
          const kind=k%4===0?'Bloom':Math.sin(x*1.7+z)>.2?'Fern':'Bush';
          under.add(kind,x,h-.08,z,x*.9+z,kind==='Bush'?.78:1.05).src='lump';
          oldBeds.push([x,z]);
        }
      }
    }
    // v0.429 Canopy Court understory pockets (Blender kit Understory.glb). Own seed, so the seeded planting
    // above is untouched. Art-directed rules, evaluated once: clustered pockets with breathing space between them,
    // tall plants kept back from the waterline, bridges, slide flight and culvert approaches; only ferns and tufts
    // near crossings so sightlines stay open. Dry land on the plateau only (same space() test as the old planting).
    yield;{
      yield;let s9=429;yield;const r9=()=>(s9=(s9*48271)%2147483647)/2147483647;
      yield;const allTrees=[...trees,...oldTrees],taken=[...beds,...oldBeds].map(([x,z])=>[x,z,.9]);
      // Boss arenas: the three culvert mouths keep a wide open apron (tall plants further back than low ones).
      yield;const arenas=(CN.outlets||[]).map(o=>[o.x-O,o.z]),avoid=[[CN.culvertApproach[0],CN.culvertApproach[1],5]];
      yield;const solids=[...CN.outcrop,...(CN.ridge?.shell||[]),...(CN.debris||[]),CN.grate].filter(b=>b&&b.w&&b.d);
      // Not the old scatter's space() test: that also blanks whole lawns. Same plateau, water, route, pad, bridge,
      // boss and hedge clearances (clear()), the rock lookout, plus rock solids.
      yield;const land=(x,z,r)=>GM.onPlateau(x,z)&&!GM.wet(x,z)&&clear(x,z,r,true)&&!lookout(x,z)&&
        solids.every(b=>Math.abs(x-b.x+O)>b.w/2+1.2||Math.abs(z-b.z)>b.d/2+1.2);
      yield;const wetRing=(x,z,r)=>{for(let k=0;k<8;k++){const a=k*Math.PI/4;if(GM.onPlateau(x+Math.cos(a)*r,z+Math.sin(a)*r)&&GM.wet(x+Math.cos(a)*r,z+Math.sin(a)*r))return true}return false};
      yield;const waterDist=(x,z)=>{for(const r of [1,1.8,2.6,3.6,5,7,10])if(wetRing(x,z,r))return r;return 99};
      yield;const spanNear=(x,z,r)=>spanPts.some(([a,b])=>Math.abs(a-x)<r&&Math.abs(b-z)<r&&Math.hypot(a-x,b-z)<r);
      yield;const R9={Tuft:.3,Bloom:.35,Fern:.8,Aroid:.8,Bush:1.1,Shade:2.6},TALL={Aroid:1,Bush:1,Shade:1};
      // Leaf reach per unit scale (kit extents), so fronds never overhang a walkway.
      yield;const REACH={Tuft:.4,Bloom:.45,Fern:1.28,Aroid:1.1,Bush:1.21,Shade:2.6};
      yield;const why={};yield;const no=k=>(why[k]=(why[k]||0)+1,false);yield;under.why=why;
      // Goal sightlines: from every route point within 45 m of a goal (island landing, north junction, the three
      // culvert mouths) to that goal. Shade crowns keep their trunks 4.5 m off each line.
      yield;const goals=[...GM.pads.filter(p=>p.id!=='entry').map(p=>[(p.x0+p.x1)/2,(p.z0+p.z1)/2]),...arenas];
      yield;const routePts=routeSegs.flatMap(([a,b])=>{const L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(L/4);return Array.from({length:n+1},(_,i)=>[a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n])});
      yield;const goalLines=goals.flatMap(([gx,gz])=>routePts.filter(([x,z])=>Math.hypot(x-gx,z-gz)<45).map(([x,z])=>[x,z,gx,gz]));
      function fits(key,x,z,s){
        const r=R9[key]*(key==='Shade'?1:s),tall=!!TALL[key];
        if(!land(x,z,Math.max(1.5,key==='Shade'?r:REACH[key]*s+.6))||gAt(x,z)<LVv.ground-.35||inWall(x,z))return no('space');
        if(arenas.some(([u,v])=>Math.hypot(u-x,v-z)<(tall?15:10)))return no('arena');
        if(avoid.some(([u,v,w])=>Math.hypot(u-x,v-z)<w))return no('avoid');
        if(allTrees.some(([u,v])=>Math.hypot(u-x,v-z)<(key==='Shade'?5.5:tall?2.2:1.1)))return no('tree');
        if(taken.some(([u,v,w])=>Math.hypot(u-x,v-z)<(w+r)*.55))return no('taken');
        if(tall&&(waterDist(x,z)<(key==='Shade'?3.6:2.6)||spanNear(x,z,key==='Shade'?9:5.5)))return no('sight');
        if(key==='Shade'&&flight.some(f=>Math.hypot(f.x-O-x,f.z-z)<8))return no('flight');
        // Crowns must not hide a goal pad (entry, island landing, junction) from the court or the overlooks.
        if(key==='Shade'&&GM.pads.some(p=>Math.hypot(Math.max(p.x0-x,0,x-p.x1),Math.max(p.z0-z,0,z-p.z1))<9))return no('pad');
        if(key==='Shade'&&goalLines.some(([ax,az,bx,bz])=>{const dx=bx-ax,dz=bz-az,t=dx*dx+dz*dz<1e-9?0:Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz)));return Math.hypot(x-ax-dx*t,z-az-dz*t)<4.5}))return no('goal');
        return true;
      }
      function put(key,x,z,s,y0=.07){
        if(!fits(key,x,z,s))return false;
        const yaw=r9()*6.28,sy=s*(key==='Shade'?.92+.16*r9():1);
        if(!onPier(x,z)&&!nearScreen(x,z))under.add(key,x,gAt(x,z)-(key==='Shade'?.3:key==='Bush'?.14:y0),z,yaw,s,sy);
        taken.push([x,z,R9[key]*(key==='Shade'?1:s)]);if(key==='Shade')allTrees.push([x,z]);
        return true;
      }
      // Nearest-first offsets on a 1.5 m lattice out to 6 m.
      yield;const NUDGE=[];yield;for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++)if(i*i+j*j<=16)NUDGE.push([i*1.5,j*1.5]);yield;NUDGE.sort((a,b)=>a[0]**2+a[1]**2-b[0]**2-b[1]**2);
      // Art-directed shade trees for the open lawns (north-east, east rim, south, west, both islands). Each must pass
      // every clearance; a failed site moves to the nearest passing spot within 6 m, otherwise it is skipped.
      yield;for(const [x,z] of [[170,-116],[214,-97],[138,-14],[46,-58],[174,-68],[100,-54],[196,-108],[62,-100],[124,-30],[205,-20],[150,-50],[86,-118],[188,-122],[58,-80],[150,-8],[110,-14],[70,-125],[195,-96]])
        {yield;const w0={...why};yield;let ok=false;yield;for(const [u,v] of NUDGE)if(put('Shade',x+u,z+v,1+.12*Math.sin(x+z))){ok=true;break}
         yield;(under.sites??=[]).push([x,z,ok||Object.keys(why).filter(k=>why[k]!==w0[k]).join('/')])}
      // Candidate pocket centres on a jittered 4 m lattice, scored by setting. A low-frequency field opens clearings.
      yield;const cand=[];
      yield;for(let z=P.z0+3;z<P.z1-3;z+=4)for(let x=P.x0+3;x<P.x1-3;x+=4){
        const cx=x+(r9()-.5)*3,cz=z+(r9()-.5)*3,j=r9();
        if(!land(cx,cz,1.5)||gAt(cx,cz)<LVv.ground-.3||arenas.some(([u,v])=>Math.hypot(u-cx,v-cz)<11))continue;
        const field=Math.sin(cx*.083+cz*.051)+.8*Math.sin(cx*.037-cz*.097+1.3);
        if(field< -.55)continue;   // clearing
        const wd=waterDist(cx,cz),g=gAt(cx,cz);
        const foot=[0,1,2,3,4,5].some(k=>{const a=k*1.047,u=cx+Math.cos(a)*5,v=cz+Math.sin(a)*5;return !GM.onPlateau(u,v)||gAt(u,v)>g+1.1})||
          CN.hedges.some(h=>h.kind==='canopyRock'&&Math.hypot(h.x-O-cx,h.z-cz)<9);
        const shade=allTrees.some(([u,v])=>Math.hypot(u-cx,v-cz)<7);
        const style=foot?'foot':wd<=5?'bank':shade?'under':'lawn';
        cand.push({x:cx,z:cz,style,wd,score:field+j*.9+(style==='lawn'?.35:0)+(style==='bank'?.25:0)});
      }
      yield;cand.sort((a,b)=>b.score-a.score);
      yield;const pockets=[];
      yield;for(const c of cand){
        yield;if(pockets.length>=130)break;
        yield;const gap=8+3*Math.sin(c.x*.31+c.z*.17);
        yield;if(pockets.some(p=>Math.hypot(p.x-c.x,p.z-c.z)<gap))continue;
        yield;pockets.push(c);
      }
      yield;const MIX={
        bank:[['Aroid',2,1.75],['Fern',5,1.5],['Tuft',6,1.35],['Bloom',3,1.3],['Bush',1,1.4]],
        foot:[['Bush',4,1.7],['Aroid',3,1.8],['Fern',6,1.6],['Tuft',4,1.35],['Bloom',2,1.3]],
        under:[['Shade',1,.95],['Fern',7,1.6],['Aroid',3,1.7],['Bush',2,1.45],['Tuft',4,1.3],['Bloom',2,1.3]],
        lawn:[['Shade',1,1.05],['Bush',4,1.6],['Aroid',2,1.7],['Fern',6,1.5],['Tuft',4,1.35],['Bloom',3,1.3]]
      };
      yield;for(const pk of pockets){
        yield;const R=3.6+2.6*r9(),lean=r9()*6.28;
        yield;for(const [key,n0,size] of MIX[pk.style]){
          yield;const n=key==='Shade'?1:Math.max(1,Math.round(n0*(.7+.6*r9())));
          yield;for(let i=0;i<n;i++)for(let tries=0;tries<7;tries++){
            // Tall plants gather toward one side of the pocket (its "back"), low ones fill the rest.
            const a=key==='Shade'?lean:TALL[key]?lean+(r9()-.5)*2.2:r9()*6.28;
            const rr=key==='Shade'?R*.35*r9():R*(TALL[key]?.25+.5*r9():.2+.8*Math.sqrt(r9()));
            const s=size*(.78+.44*r9());
            if(put(key,pk.x+Math.cos(a)*rr,pk.z+Math.sin(a)*rr,s))break;
          }
        }
      }
      // Dry shoulder pockets surveyed against the live walk, span, bank and goal tests.
      // Recheck on construction so route changes can reject a site. Use independent
      // orientation and keep the landing edges low even when the river is empty.
      yield;const shoulders=[
        ["Shade",181,-95.5,0.97],["Firebird",181,-98.5,1.18],["Firebird",181,-101.5,1.26],["Fern",181,-97,1.04],["Bloom",179.5,-97,1.01],
        ["Tuft",182.5,-95.5,1.02],["Tuft",182.5,-97,0.97],["Tuft",181,-94,1.11],["Bloom",179.5,-95.5,0.98],["Aroid",179.5,-104.5,1.16],
        ["Aroid",179.5,-107.5,1.16],["Bloom",178,-104.5,1.03],["Bloom",179.5,-106,1.11],["Tuft",179.5,-103,1.14],["Fern",178,-106,0.98],
        ["Tuft",181,-104.5,0.99],["Tuft",181,-106,0.96],["Tuft",191.5,-86.5,1.04],["Bloom",184,-91,0.95],["Bloom",193,-86.5,0.91],
        ["Fern",193,-85,1.14],["Fern",184,-92.5,0.89],["Tuft",193,-88,1.02],["Bush",193,-94,1.22],["Aroid",196,-92.5,1.45],
        ["Firebird",196,-89.5,1.38],["Tuft",191.5,-94,1.05],["Fern",193,-95.5,0.98],["Bloom",191.5,-92.5,1.06],["Tuft",191.5,-95.5,1.14],
        ["Bloom",193,-92.5,0.89],["Tuft",194.5,-94,1.11],["Bush",184,-71.5,1.23],["Bush",185.5,-68.5,1.38],["Firebird",187,-71.5,1.46],
        ["Firebird",188.5,-68.5,1.44],["Bloom",182.5,-70,0.94],["Fern",184,-70,1.08],["Fern",182.5,-71.5,1.13],["Fern",185.5,-71.5,1.11],
        ["Tuft",185.5,-70,1.02],["Bloom",182.5,-67,1.11],["Fanleaf",172,-116.5,1.49],["Tuft",173.5,-115,0.94],["Fern",172,-113.5,1.03],
        ["Tuft",172,-118,1.02],["Tuft",173.5,-113.5,0.96],["Tuft",173.5,-116.5,0.91],["Tuft",170.5,-112,0.99],["Aroid",169,-70,1.32],
        ["Firebird",164.5,-71.5,1.43],["Fanleaf",172,-71.5,1.47],["Fern",169,-68.5,0.95],["Tuft",167.5,-67,1.12],["Fern",169,-67,1.02],
        ["Bloom",166,-68.5,1.13],["Bloom",170.5,-68.5,1.07],["Tuft",170.5,-67,1.1],["Shade",152.5,-118,0.88],["Fanleaf",151,-115,1.19],
        ["Firebird",155.5,-119.5,1.32],["Bush",146.5,-118,1.21],["Fanleaf",158.5,-119.5,1.19],["Tuft",152.5,-119.5,0.91],["Tuft",151,-118,1.08],
        ["Fern",151,-119.5,1.15],["Tuft",151,-116.5,1.14],["Fern",151,-121,1.14],["Tuft",152.5,-121,1.11],["Bush",137.5,-113.5,1.36],
        ["Aroid",137.5,-116.5,1.21],["Fanleaf",137.5,-110.5,1.48],["Fanleaf",133.0,-115.34,.83],["Tuft",139,-113.5,1.07],["Tuft",139,-112,0.97],
        ["Fern",137.5,-115,0.92],["Tuft",137.5,-112,1.03],["Tuft",136,-113.5,0.9],["Bloom",139,-116.5,1.02],["Shade",154,-86.5,0.8],
        ["Aroid",157,-86.5,1.39],["Bush",151,-86.5,1.24],["Bush",152.5,-83.5,1.21],["Bloom",155.5,-88,1.13],["Fern",155.5,-86.5,1.12],
        ["Fern",154,-88,0.99],["Tuft",155.5,-85,0.89],["Tuft",152.5,-86.5,0.89],["Fern",154,-85,0.97],["Shade",137.5,-85,0.83],
        ["Aroid",140.5,-86.5,1.36],["Bush",143.5,-85,1.29],["Bush",133,-83.5,1.42],["Firebird",133,-88,1.3],["Bloom",139,-86.5,1.14],
        ["Tuft",137.5,-86.5,0.94],["Tuft",139,-88,1.09],["Tuft",136,-86.5,1.08],["Tuft",137.5,-88,1.06],["Tuft",140.5,-88,0.95],
        ["Fanleaf",142,-70,1.42],["Bush",139,-74.5,1.48],["Aroid",139,-70,1.25],["Firebird",142,-79,1.38],["Tuft",142,-73,0.99],
        ["Tuft",142,-74.5,1.15],["Tuft",142,-71.5,0.9],["Bloom",140.5,-71.5,0.91],["Tuft",140.5,-74.5,1.09],["Tuft",145,-71.5,0.89],
        ["Aroid",143.5,-61,1.23],["Firebird",140.5,-65.5,1.17],["Fern",142,-62.5,1.1],["Tuft",142,-64,0.99],["Fern",140.5,-64,0.91],
        ["Tuft",143.5,-62.5,0.93],["Bloom",140.5,-62.5,1.11],["Fern",143.5,-64,0.89],["Firebird",136,-58,1.48],["Firebird",139,-56.5,1.18],
        ["Fern",134.5,-58,0.89],["Tuft",137.5,-58,1.13],["Fern",137.5,-56.5,1.08],["Fern",139,-58,0.97],["Tuft",133,-52,1.07],
        ["Tuft",131.5,-52,1.13],["Aroid",121,-53.5,1.45],["Aroid",127,-49,1.46],["Aroid",119.5,-50.5,1.43],["Tuft",124,-53.5,0.98],
        ["Tuft",124,-52,1.11],["Fern",122.5,-53.5,1.0],["Bloom",122.5,-52,0.93],["Tuft",122.5,-55,1.1],["Fern",127,-55,0.95],
        ["Shade",113.5,-47.5,0.92],["Fanleaf",115,-50.5,1.36],["Bush",112,-44.5,1.23],["Bush",109,-46,1.33],["Fern",113.5,-49,0.96],
        ["Tuft",115,-49,1.1],["Fern",112,-47.5,1.07],["Tuft",115,-47.5,1.15],["Tuft",112,-46,1.02],["Bloom",113.5,-46,1.12],
        ["Aroid",88,-116.5,1.35],["Tuft",91,-115,1.15],["Fern",89.5,-115,1.07],["Fern",89.5,-116.5,1.06],["Fern",97,-115,1.01],
        ["Tuft",88,-118,0.96],["Tuft",86.5,-115,0.96],["Bush",79,-116.5,1.44],["Aroid",71.5,-113.5,1.37],["Firebird",74.5,-110.5,1.42],
        ["Aroid",82,-118,1.46],["Tuft",77.5,-115,1.0],["Fern",76,-118,0.93],["Tuft",74.5,-116.5,1.01],["Tuft",77.5,-118,0.93],
        ["Bloom",73,-116.5,1.15],["Tuft",73,-115,1.02],["Shade",56.5,-94,0.83],["Aroid",56.5,-97,1.26],["Firebird",59.5,-94,1.21],
        ["Aroid",56.5,-88,1.23],["Aroid",62.5,-94,1.37],["Tuft",56.5,-92.5,1.1],["Fern",58,-94,0.96],["Tuft",56.5,-95.5,0.96],
        ["Fern",58,-95.5,0.99],["Fern",58,-92.5,1.05],["Fern",56.5,-91,1.14],["Aroid",62.5,-104.5,1.27],["Bush",62.5,-101.5,1.43],
        ["Bush",59.5,-101.5,1.44],["Fern",61,-103,1.15],["Fern",61,-104.5,0.91],["Tuft",62.5,-103,1.02],["Fern",62.5,-106,1.07],
        ["Tuft",64,-104.5,1.09],["Tuft",64,-103,0.97],["Tuft",59.5,-92.5,1.08],["Tuft",55,-91,1.05],["Tuft",58,-97,1.06],
        ["Fern",59.5,-95.5,1.15],["Tuft",59.5,-97,1.05],["Bloom",55,-89.5,1.07],["Fanleaf",55,-82,1.34],["Bush",56.5,-77.5,1.19],
        ["Fern",55,-83.5,1.0],["Fern",56.5,-83.5,0.91],["Tuft",55,-85,1.13],["Tuft",56.5,-85,0.9],["Tuft",56.5,-82,0.99],
        ["Tuft",55,-86.5,1.02],["Bush",56.5,-58,1.18],["Firebird",59.5,-56.5,1.2],["Tuft",58,-62.5,1.0],["Tuft",56.5,-62.5,1.02],
        ["Fern",55,-61,1.09],["Tuft",56.5,-59.5,1.0],["Fern",58,-58,0.9],["Tuft",59.5,-58,1.07],["Fern",58,-56.5,1.09],
        ["Fern",62.5,-52,1.12],["Fern",56.5,-56.5,1.05],["Fern",55,-56.5,0.9],["Fern",62.5,-49,0.91],["Bloom",55,-58,0.99],
        ["Shade",88,-88,0.95],["Bush",88,-91,1.47],["Firebird",91,-91,1.33],["Aroid",89.5,-94,1.31],["Firebird",83.5,-85,1.15],
        ["Fern",88,-89.5,0.95],["Fern",86.5,-89.5,1.02],["Tuft",89.5,-89.5,0.93],["Fern",86.5,-88,0.97],["Bloom",86.5,-86.5,1.1],
        ["Tuft",89.5,-91,0.97],["Aroid",80.5,-77.5,1.41],["Firebird",80.5,-80.5,1.49],["Tuft",82,-79,0.92],["Bloom",80.5,-79,1.04],
        ["Tuft",82,-80.5,1.11],["Bloom",79,-77.5,1.03],["Bloom",79,-76,1.09],["Tuft",77.5,-79,1.02],["Shade",82,-62.5,0.82],
        ["Aroid",82,-65.5,1.29],["Fanleaf",79,-62.5,1.17],["Firebird",82,-59.5,1.3],["Aroid",79,-59.5,1.34],["Tuft",82,-64,1.08],
        ["Tuft",80.5,-62.5,0.89],["Tuft",83.5,-62.5,0.97],["Tuft",80.5,-64,1.0],["Fern",82,-61,0.94],["Tuft",80.5,-61,1.02],
        ["Firebird",103,-38.5,1.34],["Fanleaf",107.5,-41.5,1.15],["Firebird",100,-37,1.23],["Fern",104.5,-41.5,1.02],["Tuft",104.5,-40,1.14],
        ["Fern",101.5,-38.5,0.99],["Tuft",106,-41.5,0.97],["Bloom",104.5,-38.5,0.94],["Tuft",107.5,-43,1.05],["Bush",125.5,-26.5,1.38],
        ["Firebird",125.5,-20.5,1.2],["Fanleaf",131.5,-23.5,1.22],["Fanleaf",122.5,-20.5,1.29],["Bloom",127,-25,0.93],["Fern",125.5,-23.5,0.92],
        ["Fern",128.5,-22,0.92],["Tuft",127,-26.5,0.97],["Fern",124,-23.5,0.95],["Fern",130,-22,1.06],["Aroid",133,-26.5,1.21],
        ["Fanleaf",131.5,-29.5,1.2],["Bloom",133,-28,1.09],["Bloom",133,-31,0.95],["Tuft",133,-25,0.96],["Tuft",131.5,-26.5,0.99],
        ["Bloom",133,-32.5,1.02],["Aroid",184,-25,1.39],["Aroid",188.5,-25,1.39],["Fanleaf",181,-19,1.28],["Firebird",178,-20.5,1.23],
        ["Bloom",184,-23.5,0.94],["Tuft",182.5,-23.5,1.12],["Tuft",185.5,-23.5,0.99],["Fern",182.5,-25,1.09],["Fern",182.5,-22,1.08],
        ["Bloom",185.5,-22,1.05],["Aroid",200.5,-86.5,1.39],["Firebird",197.5,-86.5,1.29],["Bush",203.5,-88,1.18],["Aroid",200.5,-89.5,1.44],
        ["Tuft",200.5,-85,1.05],["Tuft",199,-85,1.06],["Fern",199,-86.5,1.03],["Tuft",202,-86.5,0.95],["Bloom",199,-88,0.9],
        ["Fern",200.5,-88,0.97],["Shade",224.5,-62.5,0.82],["Tuft",223,-62.5,1.1],["Tuft",223,-61,1.05],["Bloom",224.5,-64,1.11],
        ["Fern",221.5,-62.5,1.1],["Tuft",223,-59.5,1.15],["Bloom",221.5,-64,1.01],["Fanleaf",113.5,-16,1.22],["Aroid",112,-13,1.27],
        ["Tuft",113.5,-17.5,1.03],["Fern",112,-16,1.05],["Bloom",115,-19,1.15],["Fern",112,-14.5,0.89],["Bloom",110.5,-14.5,0.97],
        ["Bloom",109,-14.5,1.13],["Fanleaf",118,-86.5,1.43],["Firebird",109,-85,1.18],["Fanleaf",113.5,-83.5,1.28],["Fern",110.5,-89.5,1.13],
        ["Tuft",115,-88,1.14],["Tuft",110.5,-88,0.96],["Fern",109,-91,1.09],["Bloom",115,-86.5,1.07],["Fern",113.5,-86.5,1.0]
      ];
      yield;for(const [kind,x,z,s] of shoulders){
        yield;const test=kind==='Lily'?'Fern':kind==='Firebird'||kind==='Fanleaf'?'Bush':kind;
        yield;if(onPier(x,z)||nearScreen(x,z)||!fits(test,x,z,s))continue;
        // Route C's newer elbow steps outside the original seeded exclusion.
        yield;if(x>175&&x<198&&z<-80&&z>-113&&CN.routes.C.some(([a,b],i,path)=>{
          if(!i)return false;
          const [u,v]=path[i-1],dx=a-u,dz=b-v;
          const t=Math.max(0,Math.min(1,((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz||1)));
          return Math.hypot(x-u-t*dx,z-v-t*dz)<1.55+REACH[test]*s;
        }))continue;
        yield;const tree=kind==='Shade';
        yield;under.add(kind,x,gAt(x,z)-(tree?.29:.085),z,x*2.74-z*.61,s,s*(1+.086*Math.sin(x+z)),s,'bend');
        yield;if(tree)allTrees.push([x,z]);
        yield;taken.push([x,z,R9[test]*s]);
      }
      // v0.611 full trees with crowns that reach down to player height. They stand in overlapping groups across
      // chosen long views, so a landmark appears as the walk bends towards it. Every site has to pass the same
      // water, bridge, pad, flight, arena and goal tests as the shade trees, plus the live (not seeded) routes.
      yield;under.groves=[];
      yield;const groveLines=goalLines.filter(([ax,az,bx,bz])=>arenas.some(([u,v])=>u===bx&&v===bz)||Math.hypot(ax-bx,az-bz)<34);
      yield;const liveRoutes=Object.values(CN.routes).flatMap(r=>r.slice(1).map((b,i)=>[r[i],b]));
      yield;const groveFits=(x,z,s)=>{
        const r=3.5*s;
        return land(x,z,r)&&gAt(x,z)>=LVv.ground-.35&&!inWall(x,z)&&!onPier(x,z)&&
          !arenas.some(([u,v])=>Math.hypot(u-x,v-z)<15)&&!avoid.some(([u,v,w])=>Math.hypot(u-x,v-z)<w+r)&&
          !allTrees.some(([u,v])=>Math.hypot(u-x,v-z)<2.6)&&!under.groves.some(([u,v])=>Math.hypot(u-x,v-z)<4.4)&&waterDist(x,z)>=3.6&&!spanNear(x,z,9)&&
          !flight.some(f=>Math.hypot(f.x-O-x,f.z-z)<8)&&
          !GM.pads.some(p=>Math.hypot(Math.max(p.x0-x,0,x-p.x1),Math.max(p.z0-z,0,z-p.z1))<(p.id==='plaza'||p.id==='cove'?r+1.5:9))&&
          !liveRoutes.some(([[ax,az],[bx,bz]])=>{
            const dx=bx-ax,dz=bz-az,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1)));
            return Math.hypot(x-ax-t*dx,z-az-t*dz)<r+1.9;
          })&&
          !groveLines.some(([ax,az,bx,bz])=>{
            const dx=bx-ax,dz=bz-az,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1)));
            return Math.hypot(x-ax-t*dx,z-az-t*dz)<4.5;
          });
      };
      yield;const groves=[
        ['Broad',117.9,-82.5,1.07],['Broad',59.4,-88.5,1.13],['Broad',80.4,-88.5,1.17],['Broad',74.4,-112.5,1.13],
        ['Broad',120.9,-54,1.18],['Tier',135.9,-61.5,1.18],['Broad',78.9,-49.5,.73],['Broad',86.4,-72,1.04],['Tier',134.4,-69,1.09],
        ['Broad',59.4,-96,1.12],['Tier',126.9,-27,1.17],['Broad',149.4,-117,1.19],['Broad',87.9,-40.5,.79],['Broad',143.4,-60,1.10],
        ['Broad',56.4,-61.5,.79],['Broad',120.9,-75,1.09],['Broad',90.9,-84,1.17],['Broad',54.9,-67.5,.71],['Broad',104.4,-58.5,1.15],
        ['Tier',95.4,-36,1.19],['Broad',47.4,-111,1.06],['Broad',126.9,-64.5,.76],['Broad',78.9,-63,.94],
        ['Broad',191.4,-21,1.14],['Broad',77.4,-129,.91],['Tier',176.4,-108,.83],['Broad',95.4,-1.5,1.06],['Broad',219.9,-21,1.16],
        ['Broad',84.9,-129,1.06],['Broad',203.4,-21,1.12],['Tier',156.9,-117,1.13],['Broad',114.9,-58.5,.91],['Broad',135.9,-132,1.04],
        ['Broad',171.9,-114,1.11],['Broad',59.4,-102,.89],['Broad',101.4,-6,1.12],['Broad',156.9,-88.5,1.09],['Broad',128.4,-88.5,1.11],
        ['Broad',128.4,-73.5,1.15],['Broad',183.9,-18,1.13],['Broad',111.9,-13.5,1.19],['Tier',98.4,-57,1.11],['Broad',59.4,-126,1.14],
        ['Broad',69.9,-108,1.12],['Broad',86.4,-91.5,1.01],['Broad',44.4,-79.5,1.01],
        // v0.623 east bank: four uneven groups on the barest stretches only (behind the plaza lawn, the lagoon's far
        // rim, the north-east lawn beside its shade tree, and west of the inlet). The rim keeps its z -61 to -47
        // window, and the Stone and Tidal aprons, landings and bridge ends stay open under the same tests as above.
        ['Broad',181.5,-10.5,1.02],['Tier',186.5,-11.8,.98],['Broad',192,-10,1.1],['Broad',193.4,-15.3,.92],['Tier',197.4,-11.4,1.08],['Broad',202.4,-10.2,1.04],
        ['Broad',228.5,-68.5,.93],['Tier',223.6,-65,.9],['Broad',228.5,-63.6,.95],
        ['Broad',206,-94,1],
        ['Broad',149.5,-92,.98],['Broad',157,-97,.95],['Tier',161.8,-95.4,1]
      ];
      // Crowns also stay a metre clear of where the chase camera swings on every bend, walked either way.
      yield;for(const [kind,x,z,s] of groves){
        yield;if(!groveFits(x,z,s))continue;
        yield;under.add(kind,x,gAt(x,z)-.12,z,x*1.93+z*.57,s,s*(1+.07*Math.sin(x*.9-z)),s,'grove');
        yield;allTrees.push([x,z]);yield;under.groves.push([x,z]);
      }
      yield;under.pockets=pockets.map(p=>[+p.x.toFixed(1),+p.z.toFixed(1),p.style]);
    }
  }})();
  // Hedge and rock screens (solid beds) drawn as planting / boulder piles.
  yield;yield* (function*(){for(const h of CN.hedges){yield;const x=h.x-O,base=h.ground-.3;yield;if(h.kind==='canopyRock'){
      yield;const start=dec.children.length;
      yield;for(let i=0;i<4;i++)ball(dec,0x8f927a,x+(i-1.5)*h.w/4.5,base+1.2+(i%2)*.5,h.z+(i-1.5)*h.d/4.5,Math.max(h.w,h.d)/3,1.8+(i%2)*.6,Math.min(h.w,h.d)*.6);
      yield;westGrove.rock(start,h,x);
    }
    else{
      yield;const start=dec.children.length;
      yield;box(dec,0x4b8a42,x,(base+h.h)/2,h.z,h.w,h.h-base,h.d,.6);yield;for(let i=0;i<3;i++)ball(dec,0x5aa04d,x+(i-1)*h.w/3.5,h.h-.1,h.z+(i-1)*h.d/3.5,Math.max(1.2,h.w/2.6),.9,Math.max(1.2,h.d/2.6));
      // v0.429: the same solid screen, drawn as a two-storey broadleaf thicket from the Understory kit. The
      // collider is unchanged; the planting covers its fitted footprint and height, with ferns at the foot.
      yield;under.hold(dec,start);
      yield;const long=h.w>h.d,L=Math.max(h.w,h.d),Wd=Math.min(h.w,h.d),ht=h.h-h.ground,n=Math.ceil(L/1.35);
      // Tuck the fronds back inside the screen on the inlet turn.
      yield;const trim=h.reserve?.83:1;
      yield;const at=(t,u)=>long?[x+t,h.z+u]:[x+u*trim,h.z+t*trim],lo=trim*(Wd/2+.3)/1.21;
      // The camera passes within a metre of the inlet screen, where stacked
      // shrub cores read as green boulders. Fill the same solid footprint with
      // open leaves: tall flowering stems on the spine, broad leaves below, and
      // the lower side toward the stairs. [kit, across, along, yaw, spread, height]
      yield;if(h.reserve)for(const [key,u,v,yaw,s,tall] of [
        ['Lily',-.24,-1.36,.4,.74,1.32],['Firebird',-.12,-.3,2.1,.76,1.36],['Lily',-.26,.72,3.7,.72,1.27],['Firebird',-.1,1.52,5.2,.68,1.14],
        ['Fanleaf',-.42,-.86,2.9,.72,1.38],['Fanleaf',-.4,.22,4.4,.74,1.5],['Fanleaf',-.36,1.26,.9,.7,1.3],
        ['Aroid',.34,-1.5,1.1,.7,1.12],['Fanleaf',.36,-.72,5.9,.66,1.12],['Aroid',.4,.1,2.6,.72,1.18],['Fanleaf',.34,.94,.2,.64,1.02],['Aroid',.32,1.66,4.1,.62,.86],
        ['Fern',.74,-1.12,.7,.62,.7],['Fern',.78,.5,3.3,.6,.66],['Bloom',.86,-.34,1.8,.8,.78],['Bloom',.8,1.3,4.6,.76,.7]
      ])under.add(key,x+u,gAt(x+u,h.z+v)-.07,h.z+v,yaw,s,tall).src='hedge';
      else for(let i=0;i<n;i++){
        const t=-L/2+(i+.5)*L/n,w=Math.sin(i*2.3+x);
        let [u,v]=at(t,.12*w);under.add('Bush',u,h.ground-.12,v,i*1.9+x,lo*(1+.08*w),ht*.62/1.05).src='hedge';
        [u,v]=at(t+.4*w,-.2*w);under.add(i%3===1?'Aroid':'Bush',u,h.ground+ht*.4,v,i*2.7,lo*.8,ht*.6/(i%3===1?1.26:1.05)).src='hedge';
        for(const side of [-1,1])if((i+(side>0))%2){[u,v]=at(t,side*(Wd/2+.45));under.add(i%4?'Fern':'Tuft',u,gAt(u,v)-.06,v,i+side,.9+.15*w).src='hedge'}
      }
      yield;for(const end of [-1,1]){yield;const [u,v]=at(end*(L/2+.5),0);yield;under.add('Aroid',u,gAt(u,v)-.07,v,end*1.3+x,h.reserve?.68:1.15).src='hedge'}
    }}})();
  yield;for(const args of palmTrees)westGrove.forest.palmSite(...args);
  // Small, open planting at the two turf roots. Keep the running line between
  // them bare and leave the paved terrace, outlet rail and tower pads clear.
  yield;for(const [key,x,z,yaw,s] of [
    ['Fern',-146.36,-5.62,.8,.59],['Aroid',-146.59,-6.43,1.8,.43],
    ['Tuft',-146.16,-6.54,1,.46],['Tuft',-145.62,-6.18,2,.63],
    ['Tuft',-147.08,-6.06,.4,.54],['Tuft',-145.31,-5.94,.3,.36],
    ['Aroid',-133.62,-5.85,2.1,.63],['Fern',-134.55,-5.72,.6,.55],
    ['Tuft',-134.23,-6.47,1.7,.65],['Tuft',-133.49,-6.39,2,.46],
    ['Tuft',-135.04,-5.98,.1,.47],['Bloom',-133.32,-5.63,.7,.56],
    ['Tuft',-145.37,-6.64,.3,.41],['Tuft',-144.99,-6.55,1,.28],
    ['Tuft',-146.77,-7.22,.3,.53],['Tuft',-146.58,-7.31,2.3,.31],
    ['Tuft',-134.67,-6.28,.2,.41],['Tuft',-135.51,-5.53,1.6,.36],
    ['Tuft',-133.12,-6.21,2.4,.41],['Tuft',-132.64,-6.47,2.1,.26]
  ])under.add(key,x,grove.h-(key==='Fern' ? .06 : .018),z,yaw,s);
  // Set back the lookout planting and east stair clumps after seeded placement.
  // Later random draws and the cell / LOD policy remain untouched.
  yield;for(const it of under.items){
    yield;if(it.src==='bend'&&it.z>=-121&&it.z<=-118&&(it.x===152.5||it.x===155.5)){
      yield;const x=it.x+(it.x<154?-1.06:1.32);
      yield;it.y+=gAt(x,it.z)-gAt(it.x,it.z);yield;it.x=x;
    }
    yield;if(it.src!=='pocket'||it.x<183||it.x>185||it.z< -114||it.z> -112.5)continue;
    yield;const x=it.x+.62,z=it.z+2.32;
    yield;it.y+=gAt(x,z)-gAt(it.x,it.z);yield;it.x=x;yield;it.z=z;
  }
  yield;for(const plant of inlet.plants)under.add(...plant);
  // Lift low planting out of the refitted decks only. The seeded forest and
  // its random draws are already settled, so nothing else moves.
  yield;{
    yield;const decks=[...refit,...CN.walks.links.filter(r=>/^(pavilion|pavilionNorth|junctionEast|inletWalk|inlet|east|outlet|cove)$/.test(r.id))]
      .flatMap(r=>r.bays.map(b=>b.corners));
    yield;const reach={Tuft:.3,Bloom:.34,Fern:.8,Aroid:.7,Bush:.85,Fanleaf:.9,Firebird:.9,Lily:.8};
    yield;const gap=(p,x,z)=>{
      let best=Infinity,inside=false;
      for(let i=0,j=p.length-1;i<p.length;j=i++){
        const [ax,az]=p[j],[bx,bz]=p[i],dx=bx-ax,dz=bz-az;
        const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz)));
        best=Math.min(best,Math.hypot(x-ax-t*dx,z-az-t*dz));
        if((az>z)!==(bz>z)&&x<ax+(z-az)*dx/dz)inside=!inside;
      }
      return inside?-best:best;
    };
    yield;for(let i=under.items.length;i--;){
      yield;const it=under.items[i],r=reach[it.key];
      yield;if(!r||it.src==='rest'||it.src==='hedge')continue;
      yield;if(decks.some(p=>gap(p,it.x,it.z)<r*it.sx))under.items.splice(i,1);
    }
  }
  yield;westGrove.install();yield;under.install();
  // Keep static Canopy detail local so the main and shadow cameras can
  // frustum-cull it independently. Some tubes use absolute vertex coordinates,
  // so bucket by transformed geometry centre, not object position. Whole
  // meshes stay intact and bake computes bounds from their full extents.
  yield;{
    yield;const cells=new Map(),centre=new T.Vector3(),size=36;
    // Check the build budget per mesh and after computing a missing bound.
    yield;for(const item of [...dec.children]){
      yield;if(!item.isMesh||item.material.map||item.material.isMeshBasicMaterial)continue;
      if(!item.geometry.boundingSphere){item.geometry.computeBoundingSphere();yield}
      item.updateMatrix();
      centre.copy(item.geometry.boundingSphere.center).applyMatrix4(item.matrix);
      // The asymmetric crown can straddle the 72 m seam. Keep the original
      // root cell without changing its actual geometry bounds.
      if(item.geometry.userData.shrub)centre.copy(item.position);
      const key=Math.floor(centre.x/size)+','+Math.floor(centre.z/size);
      if(!cells.has(key))cells.set(key,group(dec));
      cells.get(key).add(item);
    }
    yield;for(const [key,cell] of cells){
      const posts=cell.children.filter(o=>o.userData.deckGuard==='shoe');
      let postCorners=0;
      if(posts.length){
        for(const o of cell.children)if(o.userData.deckGuard)postCorners+=o.geometry.index.count;
        // Keep all of the original depth triangles in this cell. Append the
        // posts so the main draw can stop after the unchanged scenery.
        cell.children.sort((a,b)=>Number(!!a.userData.deckGuard)-Number(!!b.userData.deckGuard));
      }
      // The rail, stone and planting share a draw. Keep the other parts in order and
      // count corners after bake has replaced any weathered rock forms.
      const plants=cell.children.some(o=>o.userData.wavePlant);
      const shrubs=cell.children.some(o=>o.geometry.userData.shrub);
      const hasSpill=cell.children.some(o=>o.userData.spillPlant);
      const grate=cell.children.some(o=>o.userData.ringGrateFinish);
      const sources=plants||shrubs||hasSpill||grate?cell.children.slice():null;
      const masonry=grate?cell.children.reduce((n,o)=>n+(o.userData.grateAdded??0),0):0;
      yield;const m=bake(cell,'Canopy Court rocky outcrops, bluffs and seams');
      if(hasSpill)shadeSpillway(m,sources);
      if(plants){
        const mask=new Uint8Array(m.geometry.attributes.position.count);
        let offset=0;
        for(const o of sources){
          const end=offset+(o.geometry.index?.count??o.geometry.attributes.position.count);
          if(o.userData.wavePlant)mask.fill(1,offset,end);
          offset=end;
        }
        if(offset===mask.length){
          m.geometry.setAttribute('wavePlant',new T.BufferAttribute(mask,1));
          m.material=waveBed(m.material,waveFollow);
        }
      }
      if(shrubs)finishShrubs(m,sources);
      if(grate)finishRingGrate(m,sources);
      // The refaced cell keeps the allowance it had before its ledges were added.
      yield;const baked=m?.geometry.attributes.position.count,measured=baked-masonry,is=n=>measured===n||measured===n+turnAdded;
      if(posts.length){
        const batch=new T.InstancedMesh(deckGuardGeometry,deckGuardMaterial,posts.length);
        batch.name='Canopy deck guard posts '+key;
        batch.receiveShadow=true;
        posts.forEach((o,i)=>batch.setMatrixAt(i,o.matrix));
        batch.computeBoundingSphere();
        cell.add(batch);
        // The r160 main draw hooks bracket only the colour submission. Both
        // sun paths and the sliced indexer still use the complete cell.
        m.onBeforeRender=(_r,_s,_c,geo)=>geo.setDrawRange(0,baked-postCorners);
        m.onAfterRender=(_r,_s,_c,geo)=>geo.setDrawRange(0,Infinity);
      }
      yield;if(measured===99060||measured===29976||shrubs&&cell===cells.get('2,0')){m.userData.exactTightFixture='Canopy detail '+measured;tightStaticFrustum(m);}
      // Allow the enlarged spillway cell to use the same sliced, lossless pack.
      const limit=is(135936)?140000+turnAdded:is(121872)?125000+turnAdded:100000+turnAdded;
      // One exact Wave detail row. Allow stock rendering until bounded post-pack
      // local bounds have committed; ordinary follow only, never photo/aux/shadow.
      yield;const packed=indexStaticStone(m,(shrubs&&cell===cells.get('1,0')?185000:limit)+masonry);
      if(shrubs&&cell===cells.get('2,0')&&measured===94008)void createWaveCanopyPrefix(T,()=>waveFollow.value===true).admitAfterPack(m,packed);
      yield;if(baked===8460)indexSmallFixed(m);
      if(key==='4,-3'&&baked===6102&&!posts.length&&!sources)
        indexSmallFixed(m,'Canopy Court cell 4,-3');
    }
  }
  // Culvert: concrete headwall in the north rim, one big pipe at bed level, fractured plugs released on the
  // clear, then a gush that keeps feeding the river.
  yield;const CV=CN.culvert;
  // Recess the mortar behind staggered stone courses. Everything stays in
  // outlet coordinates, with the existing log plane in front of the collar.
  function headwall(o,h){
    const wall=group(g,(o.pipeX??o.x)-O,0,o.pipeZ??o.z),north=o===CV;
    wall.rotation.y=o.yaw||0;
    const base=o.y-.62,top=north?26.48:27.86,half=north?8.1:o.half;
    const stone=[0x786553,0x89745f,0x716052,0x907962,0x806a56];
    const rows=Math.ceil((top-base)/.93),rise=(top-base)/rows;
    const depth=north?2.21:o.depth;
    box(wall,0x453d35,0,(top+base)/2,-(depth+.27)/2,2*half,top-base,depth-.27);
    if(!north){
      // Bond the exposed returns into the arch courses and bury the rear
      // ends in the bluff. Three low coping strips frame the roof slabs.
      for(const side of [-1,1]){
        for(let r=0;r<rows;r++){
          const n=5+r%2,d=(depth-.4)/n;
          for(let k=0;k<n;k++)box(wall,stone[(r*2+k*3)%5],side*half,base+(r+.5)*rise,
            -.4-(k+.5)*d,.16,rise-.033,d-.036);
        }
        box(wall,0xb59a78,side*(half-.1),top+.17,-(depth+.16)/2,.46,.35,depth-.16);
      }
      const n=Math.ceil(depth/2),d=depth/n;
      for(let i=0;i<n;i++)for(const side of [-1,1])
        box(wall,[0x998269,0xa08b71,0x99846c][(i+side+1)%3],side*(half-.33)/2,top+.1,-(i+.5)*d,
          half-.35,.23,d-.033);
    }
    for(let r=0;r<rows;r++){
      const n=(north?7:4)+(r%2),w=2*half/n,y=base+(r+.5)*rise;
      for(let k=0;k<n;k++){
        const x=(k+.5)*w-half;
        if(Math.hypot(Math.abs(x)+w/2,Math.abs(y-h)+rise/2)<3)continue;
        box(wall,stone[(r*3+k*2)%5],x,y,-.23-.025*((r+k)%3),w-.032,rise-.033,.33);
      }
    }
    if(north){
      // Return the upper two courses to the original high bank behind the pipe.
      for(let r=0;r<2;r++)for(let i=0;i<8;i++)
        box(wall,stone[(3*i+r)%5],(i-3.5)*2.02,top+.78+.87*r,-1.43,2,.85,1.36);
      box(wall,0xa48b70,0,28.51,-1.43,16.4,.25,1.62);
    }
    if(north)box(wall,0xa48b70,0,top+.17,-1,2*half+.3,.35,2.44,.055);
    else box(wall,0xb59a78,0,top+.17,.08,2*half+.28,.35,.48,.045);
    for(const side of [-1,1]){
      const x=side*(north?6.58:half-.35),count=north?5:8;
      for(let i=0;i<count;i++){
        const reach=north?4.65-i*.67:1.04-i*.075;
        box(wall,stone[(i+2)%5],x,base+(i+.5)*rise,(reach-1.85)/2,
          (north?1.48:1.04)-i*.05,rise-.025,reach+1.85);
      }
    }
    part(wall,new T.CircleGeometry(3.25,40),0x142125,0,h,.01);
    // Individual radial voussoirs leave a thin recessed joint at each edge.
    for(let i=0;i<24;i++){
      const a=i*Math.PI/12+.006,b=a+Math.PI/12-.012;
      const shape=new T.Shape(),R=i===6?3.88:3.66;
      shape.absarc(0,0,R,a,b,false);
      shape.absarc(0,0,3.04,b,a,true);shape.closePath();
      part(wall,new T.ExtrudeGeometry(shape,{depth:.52,curveSegments:3,bevelSegments:1,bevelSize:.016,bevelThickness:.028}),
        [0xbba384,0xc6ab87,0xad9478][i%3],0,h,-.15);
    }
    const fixed=bake(wall);
    if(fixed&&[11964,15420,15348].includes(fixed.geometry.attributes.position.count)){
      fixed.userData.outletMasonry=true;indexSmallFixed(fixed);
    }
  }
  yield;const updateCulverts=courtSources(live,CN,riverWater.mouths,headwall,mayShow);
  // Log jam in the dry bed (beat 2); washed out by the flood.
  yield;const debrisLogs=CN.debris.map(b=>{const m=part(live,new T.CylinderGeometry(.55,.6,Math.max(b.w,b.d)+.4,10),0x7b5434,b.x-O,b.h-.55,b.z);m.rotation.z=b.w>b.d?Math.PI/2:0;m.rotation.x=b.w>b.d?0:Math.PI/2;return m});
  // A few rubber rings drift round the full river with the current.
  // NPC follow-up: hulls for freed guest rings (one per guest ring) are built on first use, then reused.
  yield;const makeHull=b=>{const hull=palmRaft(live,d.palm.ringScale(false));
    hull.name=b.zone.vacated?'Freed '+b.zone.vacated+' ring '+b.i:(b.zone===d.spares.boats[0].zone?'Wave':'River')+' spare '+b.i;return hull};
  yield;const spareHulls=d.spares?.boats.map(b=>b.zone.vacated?null:makeHull(b));
  yield;const ringCols=[0xff7aa8,0xffd84a,0x2fd49c,0xf16d45,0x3fa9f5,0xffd84a,0xff7aa8,0x2fd49c,0x3fa9f5,0xf16d45,0xffd84a,0x2fd49c,0xff7aa8,0x3fa9f5,0xf16d45,0xffd84a].slice(0,CN.guestCount);
  yield;const rvRings=guestRings(live,ringCols),ringPose=new T.Matrix4(),ringAxis=new T.Vector3();
  yield;rvRings.name='River guest tubes';
  // Keep the shared geometry bounds local. The instances drift around the whole loop.
  yield;rvRings.boundingSphere=new T.Sphere(new T.Vector3(CN.geom.loop[0][0],CN.river.surface,CN.geom.loop[0][1]),1);
  yield;for(const [x,z] of CN.geom.loop)rvRings.boundingSphere.expandByPoint(new T.Vector3(x,CN.river.surface,z));
  yield;rvRings.boundingSphere.radius+=6;
  yield;const riverSizes=ringCols.map(()=>d.palm.ringScale(false)),waveSizes=d.pools.wave.waves.rings.map(()=>d.palm.ringScale(false));
  function setRingSize(a,kid){
    (a.zone==='canopy'?riverSizes:waveSizes)[a.ringIndex]=d.palm.ringScale(kid);
  }
  yield;const westGate=westTerrace(live,d,pavers);
  // Round plaza paving: a circle cut by the seam chord, with the two pools as holes.
  yield;const C=d.round;
  // Hub outline by angle round the plaza centre (the circle-plus-bay shape is star-shaped from there).
  yield;const outline=[];
  yield;for(let i=0;i<=360;i++){
    yield;const a=i/360*Math.PI*2,c=Math.cos(a),sn=Math.sin(a);yield;let r=C.r-6;
    yield;while(r<C.r+12&&d.bay.sdf(C.x+(r+.02)*c,C.z+(r+.02)*sn)<0)r+=.02;
    yield;outline.push([C.x+r*c,Math.max(C.seam,C.z+r*sn)]);
  }
  // Clip the ticket walk to the actual plaza arc, rather than draw both
  // coplanar tops through the same four metres of entrance.
  yield;const ticket=outline.filter(([x,z])=>z>54&&Math.abs(x)<7).reverse();
  yield;for(const side of [-1,1]){
    yield;const x=side*7,i=outline.findIndex(([u,v])=>v>54&&u<=x);
    yield;const [a,b]=outline[i-1],[c,e]=outline[i];
    yield;const point=[x,b+(e-b)*(x-a)/(c-a)];
    yield;if(side<0)ticket.unshift(point);else ticket.push(point);
  }
  yield;for(let j=1;j<ticket.length;j++){
    yield;const a=ticket[j-1],b=ticket[j];
    yield;entryStone.quad(a,[a[0],91],[b[0],91],b,d.heights.plaza,0xf0bd84);
  }
  yield;entryStone.draw(g,forecourtPaving(d));
  yield;const P=d.heights.plaza,waterMat=new T.MeshPhongMaterial({color:0x2fb7d6,transparent:true,opacity:.72,shininess:80});
  yield;yield* (function*(){{
    yield;const shape=new T.Shape();
    // Outline of the hub: the circle, bent outward west by the bay (the shared greybox.js shape), with
    // the runout pool and its back wall as one notch open to the west.
    yield;const RO=d.pools.runout,nz0=RO.cz-RO.d/2,nz1=RO.cz+RO.d/2,edgeX=z=>{let x=-40;while(d.bay.sdf(x-.05,z)<0)x-=.05;return x};
    yield;const notch=[[edgeX(nz1),nz1],[RO.cx+RO.w/2,nz1],[RO.cx+RO.w/2,nz0],[edgeX(nz0),nz0]];
    // Start at the north shoulder so the setback can cross angle zero.
    yield;d.recess.rim.forEach(([x,z],i)=>i?shape.lineTo(x,-z):shape.moveTo(x,-z));
    yield;let skipped=false;
    // Widen only the plaza polygon's east outline at the doorway; no second
    // top, extant brick UVs remain in the original park-space mapping.
    yield;const walkingOutline=[];
    yield;for(let i=0;i<outline.length;i++){
      yield;const [x,z]=outline[i],prev=outline[i-1];
      yield;const east=courtFit&&prev&&x>32&&prev[0]>32&&z>prev[1];
      yield;if(east)for(const [edge,enter] of [[courtFit.z0,true],[courtFit.z1,false]]){
        if(prev[1]<edge&&z>=edge){
          const q=(edge-prev[1])/(z-prev[1]),a=prev[0]+(x-prev[0])*q;
          walkingOutline.push(...(enter?[[a,edge],[courtFit.x,edge]]:[[courtFit.x,edge],[a,edge]]));
        }
      }
      yield;const joined=courtFit&&x>32&&z>courtFit.z0&&z<courtFit.z1;
      yield;walkingOutline.push([joined?courtFit.x:x,z]);
    }
    yield;for(const [x,z] of walkingOutline){
      yield;if(d.openings.wave(x,z))continue;
      yield;if(x<C.x-30&&z>=nz0&&z<=nz1){
        yield;if(!skipped){yield;skipped=true;yield;for(const [nx,nz] of notch)shape.lineTo(nx,-nz)}
        yield;continue;
      }
      yield;shape.lineTo(x,-z);
    }
    yield;for(const o of Object.values(d.pools)){
      yield;if(o===RO)continue;
      yield;const h=new T.Path();
      yield;if(o.poly){yield;o.poly.forEach(([x,z],i)=>i?h.lineTo(x,-z):h.moveTo(x,-z));yield;h.closePath()}
      else if(o.r)h.absarc(o.cx,-o.cz,o.r,0,Math.PI*2,true);
      else{
        const x=o.cx-o.w/2,y=-o.cz-o.d/2;
        h.moveTo(x,y);h.lineTo(x,y+o.d);h.lineTo(x+o.w,y+o.d);h.lineTo(x+o.w,y);h.closePath();
      }
      yield;shape.holes.push(h);
    }
    // Fit the lower shaft opening to the cab's 4.75 × 3.60 deck.
    // The door sill and plaza remain at boarding height.
    yield;const hub=CN.lift, liftOpening=new T.Path();
    yield;const c=Math.cos(hub.yaw),s=Math.sin(hub.yaw);
    yield;const halfWidth=2.381,halfDepth=1.806;
    yield;const corners=[[-halfWidth,-halfDepth],[-halfWidth,halfDepth],
      [halfWidth,halfDepth],[halfWidth,-halfDepth]];
    yield;corners.forEach(([u,v],i)=>{
      const x=hub.x-O+u*c+v*s,z=hub.z-u*s+v*c;
      if(i)liftOpening.lineTo(x,-z);else liftOpening.moveTo(x,-z);
    });
    yield;liftOpening.closePath();yield;shape.holes.push(liftOpening);
    // A recessed shaft base stays visible behind the closed lower doors
    // when the cab is away. Keep the existing threshold collision.
    yield;const pit=group(g,hub.x-O,0,hub.z);yield;pit.rotation.y=hub.yaw;
    yield;const well=box(pit,0x3b555e,0,P-.54,0,halfWidth*2,.16,halfDepth*2);
    yield;well.name='Hub lift pit floor';
    yield;const slab=new T.ExtrudeGeometry(shape,{depth:P,bevelEnabled:false,curveSegments:48});
    yield;const stone=plazaStone(slab,d.pools.wave.poly,pavers);
    // Re-skin only the vertical sides of the wave cutout below. Keep
    // the original plaza top, underside and every other edge intact.
    yield;const rimKeys=new Set(d.pools.wave.poly.map(([x,z])=>Math.fround(x)+','+Math.fround(-z)));
    yield;const vertices=slab.attributes.position,keep=[];
    yield;for(let i=0;i<vertices.count;i+=3){
      yield;if(Math.abs(slab.attributes.normal.getZ(i))<.01&&
        [i,i+1,i+2].every(j=>rimKeys.has(vertices.getX(j)+','+vertices.getY(j))))continue;
      yield;keep.push(i,i+1,i+2);
    }
    yield;slab.clearGroups();yield;slab.setIndex(keep);
    yield;gapFinish.wall(slab,stone);
    yield;const paving=part(g,slab,stone,0,0,0);
    // The Hub side of the Gap is fitted ledges (gap-banks.js), carved back from this line.
    // Take away only the flat fascia between them, signed by gapFinish.wall.
    yield;{
      yield;const ids=slab.index,uv=slab.attributes.uv,N=slab.attributes.normal,rest=[],rim=[];
      yield;for(let i=0;i<ids.count;i+=3){
        yield;const ix=[ids.getX(i),ids.getX(i+1),ids.getX(i+2)];
        yield;if(ix.every(j=>uv.getX(j)<-1&&Math.abs(N.getZ(j))<.01&&vertices.getX(j)>-17&&vertices.getX(j)<33.1)){rim.push(...ix);continue}
        yield;rest.push(...ix);
      }
      yield;slab.setIndex(rest);
      // Keep the removed north fascia as the solid deck's sun silhouette.
      // Its vertices are in extrusion space. Isolate this long arc from the
      // plaza origin cell so its bounds never enlarge unrelated batches.
      if(rim.length){
        // The ledges recess to radius 47.05 and the sand runs to 47.
        // Keep the lip exact. Inset only the depth proxy's foot so it stays
        // behind the backing even at the raised sand toe (up to .49 m).
        const skin=new T.BufferAttribute(new Float32Array((rim.length+3)*3),3);
        let west=-1;
        for(let i=0;i<rim.length;i++){
          const j=rim[i],x=vertices.getX(j),y=vertices.getY(j),h=vertices.getZ(j);
          // Keep the east joint where gap-banks holds the stone on the lip.
          const inset=h===0&&x<32.2?1.10/C.r:0;
          if(h===0&&(west<0||x<vertices.getX(rim[west])))west=i;
          skin.setXYZ(i,x-(x-C.x)*inset,y-(y+C.z)*inset,h);
        }
        // Close the west end against the return, preserving its outer shadow.
        const end=rim.length,w=rim[west];
        skin.copyAt(end,skin,west);
        skin.copyAt(end+1,vertices,w);
        skin.setXYZ(end+2,vertices.getX(w),vertices.getY(w),P);
        const face=new T.BufferGeometry().setAttribute('position',skin);
        const deck=sceneryShadows(live);
        deck.mesh(face,new T.Matrix4().makeRotationX(-Math.PI/2),'Hub gap deck');
        deck.build();
      }
    }
    yield;const settledGapBanks=gapBanks(live,d);
    yield;if(settledGapBanks?.geometry.index?.count===94416&&!settledGapBanks.castShadow)
      void staticSpatialBatchSliced(settledGapBanks,24,"Gap ledge cells");

    yield;const path=d.palm.path,x=path.x-O,z=path.z,plazaEnd=x+path.w/2+2;
    yield;const approach=new T.Shape([
      [x-path.w/2,-z-path.d/2],[plazaEnd,-z-path.d/2],
      [plazaEnd,-z+path.d/2],[x-path.w/2,-z+path.d/2]
    ].map(([u,v])=>new T.Vector2(u,v)));
    // Continue the same paving print beneath the curved plaza edge.
    yield;const approachSlab=new T.ExtrudeGeometry(approach,{depth:P-.021,bevelEnabled:false});
    yield;const {position,normal,uv}=approachSlab.attributes;
    yield;for(let i=0;i<position.count;i++){
      yield;if(normal.getZ(i)>.9)uv.setXY(i,(768+position.getX(i)*10)/1536,1-(540-position.getY(i)*10)/1152);
      else uv.setXY(i,.02,.02);
    }
    yield;const trailPaving=part(g,approachSlab,stone,0,0,0);
    yield;trailPaving.castShadow=false;
    yield;trailPaving.rotation.x=-Math.PI/2;
    yield;paving.castShadow=false;
    yield;paving.rotation.x=-Math.PI/2;
  }})();
  // Flat faces in the paving batch keep the narrow inlays crisp at grazing
  // angles. A small depth bias separates the colour from the slab.
  yield;for(const radius of [12,13]){
    yield;const band=new T.RingGeometry(radius-.15,radius+.15,160);
    yield;part(g,band,blue,C.x,P+.012,C.z).rotation.x=-Math.PI/2;
  }
  // The white inner rim line: the original circle, except across the bay, where it follows the bay
  // outline 1.2 inside (only over paving, so it skips the pool notch) instead of cutting the aprons.
  yield;yield* (function*(){{
    yield;const span=outline.map(([x,z],i)=>[i/360*Math.PI*2,Math.hypot(x-C.x,z-C.z)>C.r+.01]).filter(e=>e[1]).map(e=>e[0]);
    yield;const a0=Math.min(...span)-.02,a1=Math.max(...span)+.02;
    // Leave the new basin clear of the old perimeter stripe.
    yield;const angle=([x,z])=>Math.atan2(z-C.z,x-C.x),rim=d.recess.rim;
    yield;const northReturn=Math.PI*2+angle(rim[0]);
    yield;const stockRuns=[[angle(rim.at(-1)),a0],
      [a1,Math.PI+Math.asin((C.z+6)/(C.r-1.2))],
      [Math.PI+Math.asin((C.z+16)/(C.r-1.2)),northReturn]];
    yield;const r=C.r-1.2,cut=courtFit&&[Math.asin((courtFit.z0-C.z-.18)/r),Math.asin((courtFit.z1-C.z+.18)/r)];
    yield;const runs=stockRuns.flatMap(([from,to])=>{
      if(!cut||to<=cut[0]||from>=cut[1])return [[from,to]];
      return [[from,Math.min(to,cut[0])],[Math.max(from,cut[1]),to]].filter(([a,b])=>b>a);
    });
    yield;for(const [from,to] of runs){
      yield;const across=8,steps=Math.ceil(26*(to-from));
      yield;const geo=new T.TorusGeometry(r,.12,across,steps,to-from);
      yield;geo.rotateZ(from);yield;part(g,geo,white,C.x,P+.04,C.z).rotation.x=Math.PI/2;
      yield;if(to===northReturn){
        // Close precisely the exposed north miter with the existing rim's own end ring.
        // No duplicate rim length, moving water, altered edge, or new material.
        yield;const pos=geo.attributes.position,verts=[],cx=r*Math.cos(to),cy=r*Math.sin(to);
        yield;for(let j=0;j<across;j++){
          yield;verts.push(cx,cy,0);
          yield;for(const i of [j+1,j]){
            yield;const k=i*(steps+1)+steps;
            yield;verts.push(pos.getX(k),pos.getY(k),pos.getZ(k));
          }
        }
        yield;const cap=new T.BufferGeometry();yield;cap.setAttribute('position',new T.Float32BufferAttribute(verts,3));yield;cap.computeVertexNormals();
        yield;part(g,cap,white,C.x,P+.04,C.z).rotation.x=Math.PI/2;
      }
    }
    yield;if(cut)for(const a of cut){
      // Cap the exposed torus end exactly, matching the same cross-section.
      const vv=[],nx=Math.cos(a),nz=Math.sin(a),cx=nx*r,cz=nz*r;
      for(let j=0;j<8;j++){
        vv.push(cx,0,cz);
        for(const i of [j,j+1]){
          const k=i/8*2*Math.PI,rad=.12*Math.cos(k);
          vv.push(cx+nx*rad,.12*Math.sin(k),cz+nz*rad);
        }
      }
      const cap=new T.BufferGeometry();cap.setAttribute('position',new T.Float32BufferAttribute(vv,3));cap.computeVertexNormals();
      part(g,cap,new T.MeshPhongMaterial({color:white,side:T.DoubleSide}),C.x,P+.04,C.z);
    }
    yield;const B=d.bay,inner=[];
    yield;for(let a=a0;a<=a1+1e-9;a+=(a1-a0)/120){
      yield;let r=C.r-6;yield;const c=Math.cos(a),sn=Math.sin(a);yield;while(B.sdf(C.x+(r+.02)*c,C.z+(r+.02)*sn)<0)r+=.02;
      yield;const x=C.x+r*c,z=C.z+r*sn,e=.05,gx=B.sdf(x+e,z)-B.sdf(x-e,z),gz=B.sdf(x,z+e)-B.sdf(x,z-e),l=Math.hypot(gx,gz);
      yield;inner.push([x-gx/l*1.2,z-gz/l*1.2]);
    }
    yield;for(let i=0;i<inner.length-1;i++){
      yield;const [x0,z0]=inner[i],[x1,z1]=inner[i+1],x=(x0+x1)/2,z=(z0+z1)/2;
      yield;if(d.openings.west(x,z)||d.openings.boutique(x,z)||
        !(d.plaza.contains(x+O,z)||d.bayPaving.contains(x+O,z)))continue;
      yield;box(g,white,x,P+.04,z,.24,.1,Math.hypot(x1-x0,z1-z0)+.05).rotation.y=Math.atan2(x1-x0,z1-z0);
    }
  }})();
  yield;for(let x=-32;x<=32;x+=2){
    yield;const a=Math.asin(x/C.r);
    yield;box(g,white,x,P+.04,C.z-C.r*Math.cos(a)+.36,1,.08,.4).rotation.y=-a;
  }
  // The animated spill, tram and both entrances stay independent of the optional ridge.
  // Isolate even the old plunge shelves from the park bake so the swap is all-or-nothing.
  yield;const original=group(live),shelves=group(original);
  yield;original.name='Old ridge';
  yield;entranceRidge(original,shelves);
  yield;bake(shelves);
  yield;parkAsset('Divide',asset=>{
    for(const name of ['Layered_rock','Pools','Foliage']){
      if(!asset.getObjectByName(name)?.geometry?.attributes.color)throw Error('Incomplete divide: '+name);
    }
    asset.traverse(o=>{if(o.isMesh)o.castShadow=false});
    const ridge=asset.getObjectByName('Layered_rock'),rainSide=authoredSandstone('Divide',ridge);
    if(rainSide){
      const originalRainGeometry=ridge.geometry,originalRainMaterial=ridge.material;
      stoneSkin(ridge,rainSide,'Splash Heights-facing Divide rock',undefined,.53);
      replaceRainRock(ridge,rainSide,originalRainGeometry,originalRainMaterial,
        rock=>onCanyonJunction(live,()=>rock.removeFromParent()));
    }
    trimDivideAtTutorialGate(ridge);
    const divideFoliage=asset.getObjectByName('Foliage');
    trimDivideAtTutorialGate(divideFoliage);
    live.add(asset);
    // Keep the complete authored foliage visible while its identical spatial cells are built.
    void staticSpatialBatchSliced(divideFoliage,24,'Divide foliage partition').then(root=>compactSettledDivide(divideFoliage,root));
    retireOwnedArtTree(original);
  },'0.376.0-dev');
  // Face the south approach. Keep both feet outside the playable lane.
  yield;{
    yield;const z=54.5;yield;const entrySignRoot=group(live);entrySignRoot.name="Splash Heights entrance sign header";
    yield;const entryHeader=group(entrySignRoot);entryHeader.name="Splash Heights entrance sign fallback";
    yield;for(const side of [-1,1]){
      yield;const x=side*7.35;
      yield;rod(g,blue,x,P+3.3,z,.34,6.6);
      yield;for(const h of [.45,4.5,6.15])rod(g,amber,x,P+h,z,.39,.19);
      yield;box(entryHeader,mint,side*5.85,P+5.65,z,3.3,.56,.54,.12);
      yield;ring(entryHeader,amber,side*5.89,P+5.65,z+.32,.62,.16);
      yield;for(const a of [-1,1])for(const b of [-1,1])
        box(entryHeader,white,side*5.89+a*.44,P+5.65+b*.44,z+.32,.31,.36,.33,.06).rotation.z=-a*b*.785;
    }
    yield;box(entryHeader,amber,0,P+5.65,z,10.4,2.28,.65,.26);
    yield;box(entryHeader,blue,0,P+5.65,z+.2,10.13,2.06,.48,.21);
    yield;const front=label(entryHeader,'SPLASH HEIGHTS',0,P+5.65,z+.45,9.67,1.73,'#136480');
    yield;front.material.side=T.FrontSide;preserveTrialColor(front.material);
    yield;const back=front.clone();yield;back.position.z=z-.34;yield;back.rotation.y=Math.PI;yield;entryHeader.add(back);
    // Retain the existing post collision and original fallback until the authored PBR header is complete.
    yield;parkAsset("SplashEntranceSign",asset=>{
      const bounds=new T.Box3().setFromObject(asset,true);let count=0,triangles=0;
      asset.traverse(o=>{if(!o.isMesh)return;
        const materials=Array.isArray(o.material)?o.material:[o.material];
        if(!materials.every(m=>m?.isMeshStandardMaterial))throw Error("Entrance sign PBR materials missing");
        count++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;
        for(const m of materials)if(m.name==='04   /   Porcelain letters')preserveTrialColor(m);
        o.castShadow=o.receiveShadow=true;
      });
      if(!count||count>32||triangles>80000||bounds.min.x> -7.1||bounds.max.x<7.1||bounds.min.x< -7.8||bounds.max.x>7.8||bounds.min.y<3.8||bounds.max.y>7.9||Math.max(Math.abs(bounds.min.z),Math.abs(bounds.max.z))>1.2)throw Error("Entrance sign geometry does not fit the gateway");
      asset.position.set(0,P,z);asset.name="Splash Heights entrance sign authored";
      entrySignRoot.add(asset);entryHeader.visible=false;
      entrySignRoot.userData.entranceArtRevision=1;
    },"0.1537.0-dev");
  }
  yield;if(d.canyon.fan)canyonFloor(live,d,outline);
  yield;const canyon=canyonScenery(live,d);
  yield;canyonTown(live,d,canyon.preview);
  yield;const galleryView=canyonGallery(live,d);
  yield;parkAsset('CanyonBanner',frame=>{
    const {x,z,yaw,scale}=d.canyon.preview;
    frame.position.set(x,d.orange.pad.h,z);
    frame.rotation.y=yaw;frame.scale.setScalar(scale);
    frame.traverse(o=>{
      if(!o.isMesh)return;
      o.castShadow=true;
      const map=o.material.map;
      if(!map)return;
      map.colorSpace=T.SRGBColorSpace;
      map.minFilter=T.LinearMipmapLinearFilter;
      map.anisotropy=8;
      // Keep the shaded print legible against the sunlit sandstone.
      o.material.emissiveMap=map;
      o.material.emissive.setRGB(.32,.32,.32);
      if(o.material.name==='Offset print')preserveTrialColor(o.material);
    });
    canyon.preview.add(frame);
  },'0.662.0-dev');
  yield;const {update:gateView,flume}=canyonGateView(live,d,canyon);
  plazaStoneShadows(live,flume);
  yield;const splashSight=splashFollow(flume);
  yield;const tram=canyonTram(live),spillTick=ridgeSpill(live);
  // Keep the stone bay intact until its replacement loads. Neither group owns the moving hardware.
  yield;const jambBackup=group(live);
  yield;onCanyonJunction(live,()=>jambBackup.removeFromParent());
  yield;const oldBay=group(live),runoutOld=group(live),splashBackup=group(live);
  yield;splashBackup.name='Palm splashdown rock backup';
  // Berm: grassy ring with the arrival, Palm River and Filter Works openings.
  // Each segment sits outside the hub outline along the shape's normal, 4 thick, thinned at the bay's
  // back so it stays clear of the reserved flume corridor.
  yield;yield* (function*(){{
    yield;const B=d.bay,normal=(x,z)=>{const e=.05,gx=B.sdf(x+e,z)-B.sdf(x-e,z),gz=B.sdf(x,z+e)-B.sdf(x,z-e),l=Math.hypot(gx,gz);return [gx/l,gz/l]};
    yield;const mids=outline.map(([x,z])=>{
      const [nx,nz]=normal(x,z);let t=4;if(x+nx*t<B.back)t=Math.max(.5,(x-B.back)/-nx);
      return [x+nx*t/2,z+nz*t/2,t];
    });
    yield;for(let i=0;i<mids.length-1;i++){
      yield;const [x0,z0,t0]=mids[i],[x1,z1,t1]=mids[i+1],x=(x0+x1)/2,z=(z0+z1)/2,len=Math.hypot(x1-x0,z1-z0);
      yield;if(len<.01||!d.berm.contains(x+O,z)||B.inWall(x,z))continue;
      // Stop the rendered south return at the planted edge, clear of the lamp.
      yield;if(i===182)continue;
      yield;const rock=i>=12&&i<20||i>=26&&i<81||i>=99&&i<127||i>=146&&i<168||i>=179&&i<184||i>=241&&i<250||i>=193&&i<199||i===178;
      // The berm is segmented by polar angle. Clip the ends of the two
      // vertical jamb segments to the real opening rather than rounding
      // to the nearest segment centre and poking into an outside rail.
      yield;const ro=d.pools.runout;
      yield;if(x<B.wall&&Math.abs(z-ro.cz)<ro.d/2+2&&Math.abs(x1-x0)<.01){
        yield;const side=Math.sign(z-ro.cz),edge=ro.cz+side*ro.d/2;
        yield;const near=Math.max(0,side*(z-edge)-len/2-.1),far=side*(z-edge)+len/2+.1;
        yield;if(far>near){
          yield;const m=box(i>=162&&i<=181?runoutOld:g,rock?0x91694e:0x8fb86a,x,P+6,edge+side*(near+far)/2,(t0+t1)/2,12,far-near);
          yield;if(d.canyon.along(x,z)>38&&Math.abs(d.canyon.across(x,z))<17.2)fitCanyonBerm(m,d.canyon);else rockPart(m,ROCK.natural,undefined,!rock);
        }
        yield;continue;
      }
      // Seat the shaft masonry inside the berm, behind the platform's
      // swept corner. Preserve the outer radius and close the joints.
      // The last radial core backs the recessed north Wave Pool walk.
      yield;const inset=i===324 ? 1.2 : i>=58&&i<69 ? .39 : 0;
      yield;const normalYaw=Math.atan2(x1-x0,z1-z0);
      // v0.248: the jamb beside the walking opening stays low so the tunnel mouth shows over it.
      yield;const jamb=i>=193&&i<199,hh=jamb?6.4+(i-193)*.5:12;
      // Recess the visible core on the plaza side of the planted jamb.
      yield;const recess=jamb?Math.min(1.25,(t0+t1)/2-.24):0;
      yield;const shift=(inset-recess)/2;
      yield;const ticketEdge=i>=73&&i<=81||i>=98&&i<125;
      yield;const seg=box((i>=125&&i<=128||i>=144&&i<=149)?jambBackup:ticketEdge?ticketRock:i>=161&&i<=181?runoutOld:jamb?palmFallback:i===26||i===27?oldBay:g,rock?0x91694e:i%4<2?0x8fb86a:0x84ad60,
        x+Math.cos(normalYaw)*shift,P+hh/2,z-Math.sin(normalYaw)*shift-(jamb&&z>-5?.65:0),
        (t0+t1)/2-inset-recess,hh,len+.2);
      yield;seg.rotation.y=normalYaw;
      // A tangent segment's outer corner swings past the Works opening. Behind the
      // shutter frame, stop it inside the entry court's side walls (z 20 and 30).
      if(courtFit&&x>40&&Math.abs(z-25)<10){
        seg.updateMatrix();
        const cut=seg.geometry.clone(),p=cut.attributes.position;
        if(z<25){
          // The weathered stone is rebuilt from local bounds. Cutting just
          // the outer corner lets it grow back through the first two bays.
          // Keep the pool-side end at -.5 and stop the whole opposite end
          // 4 cm inside the north wall, measured at the furthest corner.
          const m=seg.matrix.elements;
          const end=(courtFit.z0-.04-z-Math.abs(m[2])*.5)/m[10];
          if(end>-.5&&end<.5){
            for(let k=0;k<p.count;k++)p.setZ(k,Math.min(p.getZ(k),end));
            cut.computeBoundingBox(); // The shared unit cube can already have cached bounds.
          }
        }else{
          const back=seg.matrix.clone().invert(),v=new T.Vector3();
          for(let k=0;k<p.count;k++){
            v.fromBufferAttribute(p,k).applyMatrix4(seg.matrix);
            if(v.x<46.9)continue;
            v.z=Math.max(v.z,courtFit.z1+.1);
            v.applyMatrix4(back);p.setXYZ(k,v.x,v.y,v.z);
          }
        }
        seg.geometry=cut;
      }
      yield;if(d.canyon.along(x,z)>38&&Math.abs(d.canyon.across(x,z))<17.2)fitCanyonBerm(seg,d.canyon);else rockPart(seg,ROCK.natural,undefined,!rock);
    }
  }})();
  // The two door reveals sit on the corridor side walls, outside z20..30.
  yield;for(const [x,z] of [[46.26,19.51],[42.8,30.52]]){
    yield;for(let j=0;j<6;j++)
      box(oldBay,j%2?0xc18c65:0xd5a47a,x,9+j*1.97,z,1.05,2,.95,.09);
  }
  yield;yield* plazaBluffs(g,outline,P,d.recess.rim,oldBay,runoutOld,d.canyon,ticketRock,jambBackup);
  yield;bake(ticketRock,'Original SplashHeadlands');
  yield;if(d.tutorial&&C.r===48&&C.z===8&&P===8)parkAsset('SplashHeadlands',model=>{
    const stone=model.getObjectByName('SplashHeadlands'),sprigs=model.getObjectByName('Leaves');
    if(!stone?.geometry?.attributes.color||!stone.geometry.attributes.normal||
       !sprigs?.geometry?.attributes.color)return;
    stoneSkin(stone,ROCK.natural,'SplashHeadlands',undefined,0,true);
    stone.castShadow=sprigs.castShadow=false;
    stone.geometry.computeBoundingBox();
    const {min,max}=stone.geometry.boundingBox;
    if(Math.abs(min.y-7.76)>.002||Math.abs(max.z-83)>.002||
       Math.abs(min.x+30.2)>.002||Math.abs(max.x-14.9)>.002)return;
    live.add(model);
    // Tuck only the buried ticket return into the new rock. Preserve
    // the plaza front and Leaves. No topology or collision changes.
    onCanyonJunction(live,()=>{
      const p=stone.geometry.attributes.position,C=d.canyon;
      for(let i=0;i<p.count;i++){
        const x=p.getX(i),z=p.getZ(i),y=p.getY(i),u=C.along(x,z),v=C.across(x,z);
        if(u<=47.1||v>=18)continue;
        const w=1-T.MathUtils.smoothstep(v,16.8,18);
        const offset=.49*w*Math.max(0,u-47.1);
        p.setXYZ(i,x-C.nx*offset,y,z-C.nz*offset);
      }
      p.needsUpdate=true;stone.geometry.computeBoundingBox();stone.geometry.computeBoundingSphere();
      plazaStoneShadows(model,stone);
    });
    retireOwnedArtTree(ticketRock);
    d.enableEntryHeadlands?.();
  },'join-a');

  // The visible hand-offs where the curved hub rim meets the promenade
  // and the hard outlet cheek. These narrow sandstone returns are fitted
  // onto the existing cores; not part of the shaft, pipe or doorway.
  yield;const mortarReturn=(x,z,normalX,normalZ,base,width,courses,seed)=>{
    const yaw=Math.atan2(normalX,normalZ);
    let y=base;
    for(let i=0;i<courses.length;i++){
      const h=courses[i],t=.15*Math.sin(seed+i*2.39),d=.30+.055*Math.sin(i*2.5+seed);
      const v=box(g,[0xc18c67,0xc99672,0xb27d5b,0xc29875][(i+seed)%4],
          x+normalZ*t-normalX*.05,y+h*.48,z-normalX*t-normalZ*.05,width*(.83+.20*Math.sin(.93*i+seed)**2),h*1.3,d*2);
      v.rotation.y=yaw;
      rockPart(v,ROCK.natural,'Fitted shallow guest-facing sandstone returns');
      y+=h;
    }
  };
  yield;mortarReturn(-23.63,-33.68,.49,.872,8.14,2.48,[1.6,1.12,1.95,1.63,1.24,1.44,1.94,.97],2);
  yield;mortarReturn(-15.69,-37.52,.327,.945,8.06,2.46,[1.84,1.35,1.88,1.27,2.1,1.33,1.51,1.44],3);
  yield;mortarReturn(-15.81,-38.94,.943,-.333,8.07,1.7,[1.05,1.61,1.27,1.99,1.63,1.4,1.78,1.4],4);
  yield;parkAsset('Terrace',model=>{
    // Seat the brown service pipe just above the wall stripe, under the lift feeder.
    // Rigid part shifts: the run and top clamp drop, the middle clamp re-centres, the foot stays.
    model.traverse(m=>{
      if(!m.isMesh||m.name!=='East_line')return;
      const p=m.geometry.attributes.position;
      m.geometry.computeBoundingBox();
      if(Math.abs(m.geometry.boundingBox.max.y-16.8)>.02)return;
      for(let i=0;i<p.count;i++){
        const y=p.getY(i);
        if(y>12)p.setY(i,y-(y>15?2.71:1.55));
      }
      p.needsUpdate=true;
      m.geometry.computeBoundingBox();m.geometry.computeBoundingSphere();
    });
    finishAsset?.(model);
    stationaryRoot(model);live.add(model);
    retireOwnedArtTree(oldBay);
  },'0.1444.0-dev');
  yield;const shopTrim=group(live);
  yield;shopTrim.name='Shop trim backup';
  yield;shopGarden(g,d.shop,P,palmFallback,shopTrim);
  yield;swimSupplies(g,d.shop,P,shopTrim,shopLiner);
  yield;resortRow(g,d.shop,P,shopTrim);
  yield;const arcadeRoot=group(scene,O,0,0),arcade=arcadeView(arcadeRoot,d.shop.arcade,P,d.crowd.contact);
  yield;const salvageView=hubSalvage(live,d),kiosks=concessionRefit();
  yield;promenade(live,d.shop,P,shopTrim,salvageView,outletFaces(d.feed).palm,kiosks);
  // Back wall behind the pool, with three flume mouths in its three lanes: the live teal slide in the
  // middle and a colour-matched opening on either side.
  yield;yield* (function*(){{
    yield;const RO=d.pools.runout,B=d.bay,lintel=0x966844,x0=B.wall-B.depth,x1=B.wall,cx=(x0+x1)/2,w=x1-x0,z0=RO.cz-RO.d/2,z1=RO.cz+RO.d/2;
    yield;box(g,blue,cx,4,RO.cz,w,8,RO.d);
    yield;const mouths=B.lanes.map((z,i)=>({z,half:i===1?1.6:1.37,top:15,color:[d.palm.leads[0],d.slide,d.palm.leads[1]][i].shellColor}));
    yield;const cheeks=group(live);yield;cheeks.name='Original runout cheek liners';
    yield;const head=mouths[0].top,cap=head+.245;
    yield;let z=z0,bar=z0-.07;
    yield;for(const [i,m] of mouths.entries()){
      yield;if(m.z-m.half-z>.01)box(cheeks,navy,cx,(8+head)/2,(z+m.z-m.half)/2,w,head-8,m.z-m.half-z);
      yield;z=m.z+m.half;
      // Butt adjacent coloured strips at each divider centre. Keep the outer ends.
      yield;const next=mouths[i+1],end=next?(z+next.z-next.half)/2:z1+.07;
      yield;box(g,m.color,x1+.05,(head+cap)/2,(bar+end)/2,.2,cap-head,end-bar);
      yield;bar=end;
    }
    yield;if(z1-z>.01)box(cheeks,navy,cx,(8+head)/2,(z+z1)/2,w,head-8,z1-z);
    yield;bake(cheeks);
    // Single soffit behind the coloured bars. One uninterrupted fallback lintel
    // keeps the full opening clear until the connected rock and returns load.
    yield;box(g,navy,cx-.025,(head+cap)/2,RO.cz,w-.05,cap-head,RO.d);
    yield;const outline=new T.Shape();
    yield;outline.moveTo(x0,cap);
    yield;for(const [setback,h] of [[.04,0],[.013,.37],[.16,1.24],[.39,1.52],[.11,1.82],
        [.02,2.42],[.16,2.89],[.36,3.07],[.15,3.31],[.05,4.12],[.29,4.78],[.6,5.08]])
      outline.lineTo(x1-setback,cap+h);
    yield;outline.lineTo(x0,cap+5.08);yield;outline.closePath();
    yield;const lintelShape=new T.ExtrudeGeometry(outline,{depth:RO.d,bevelEnabled:false});
    yield;rockPart(part(runoutOld,lintelShape,lintel,0,0,z0),ROCK.natural);
    yield;bake(runoutOld,'Original runout stone');
    yield;if([x0,x1,z0,z1,...B.lanes,head,P].every((v,i)=>Math.abs(v-[-52.2,-49,9.5,18.5,10.9,14,17.1,15,8][i])<.0001)){
      yield;parkAsset('PalmRunoutSteel',kit=>{
        const steel=kit.getObjectByName('RunoutCheeks');
        if(!steel?.isMesh||!steel.geometry.attributes.color||!steel.material.isMeshStandardMaterial)return;
        steel.geometry.computeBoundingBox();
        if(steel.geometry.boundingBox.max.y>head+.0001)return;
        runoutFinish(steel,finishAsset);
        steel.castShadow=steel.receiveShadow=true;live.add(steel);
        cheeks.removeFromParent();cheeks.traverse(o=>{if(o.isMesh)o.geometry.dispose()});
      },'palm-runout-lower-b');
      // One continuous face: both cheeks reach the outside dividers' front
      // edges, the crown runs over the mouths and the raft return enters a
      // trimmed slot. Replaces the former span and the separate planted ledge.
      yield;parkAsset('PalmSplashdown',model=>{
        const stone=model.getObjectByName('PalmSplashdown'),leaves=model.getObjectByName('Leaves'),trim=model.getObjectByName('ReturnSlotTrim');
        if(!stone?.geometry?.attributes.color||!stone.geometry.attributes.normal||!leaves?.geometry?.attributes.color||!trim?.isMesh)return;
        stoneSkin(stone,ROCK.natural,'Palm splashdown continuous sandstone',undefined,0,true);
        stone.castShadow=leaves.castShadow=trim.castShadow=false;
        live.add(model);plazaStoneShadows(model,stone);retireOwnedArtTree(runoutOld);retireOwnedArtTree(splashBackup);
      },'splashdown-c');
    }
    // Lane lines on the deep floor in front of the three mouths.
    yield;for(const lz of [(B.lanes[0]+B.lanes[1])/2,(B.lanes[1]+B.lanes[2])/2])box(g,white,(x1+RO.lip)/2,RO.deep+.03,lz,RO.lip-x1,.04,.18);
  }})();
  // Basin Plaza fountain (v0.69, visual only). The collision is unchanged: the same 3.5 round,
  // walkable top at f0.h, so the direct route still steps over it. The basin wall keeps its old
  // silhouette; the tiers start above Joelbot's head, and the paving and planting are flush.
  yield;let wakes,waveView=null,waterfallView=null;
  yield;const gardenTrim=hubGarden(g,d,O);
  // v0.250: hubCliffs (sandstone on the inside of the corridor's north wall) is retired; that face is now the
  // concrete lining of the Filter Works staff tunnel behind the shutter.
  yield;rimPlant(g,d);
  yield;beachStone(oldBay,d);
  yield;const f0=d.fountain,FX=f0.x-O,FY=f0.h,FZ=f0.z,FR=f0.radius,sand=0xf3dca6,tile=0x008986,spray=0xbff3ff;
  yield;const flat=(parent,geo,c,y)=>{const m=part(parent,geo,c,0,y,0);m.rotation.x=-Math.PI/2;return m};
  // clear water and the Fountain.glb swap live in fountain-kit.js.
  yield;const fountainView=fountainWaterView(live,FX,FY,FZ,finishAsset);
  yield;yield* (function*(){{
    // Stone: basin wall, tile band, coping lip, pedestal, two playful bowls, nozzles. One baked mesh.
    yield;const stone=group(g,FX,0,FZ);
    // Match the 40 stone blocks around the plinth. The wall must tuck
    // under the rounded coping all the way around, including mid-facet.
    yield;const sides=40;
    // Basin and pedestal remain the same when the Fountain.glb replaces
    // the fallback. Low-profile bowls keep a clean silhouette while dry.
    yield;shade.round(FX,FY-.6,FZ,FR-.05,FR-.05,1.16,'Fountain basin',24);
    yield;shade.round(FX,FY+1.04,FZ,.29,.41,2.08,'Fountain pedestal',8);
    yield;shade.round(FX,FY+2.2,FZ,1.41,.54,.41,'Fountain lower cup',16);
    yield;shade.round(FX,FY+2.72,FZ,.17,.22,.56,'Fountain stem',8);
    yield;shade.round(FX,FY+3.10,FZ,.74,.29,.30,'Fountain upper cup',12);
    // Flush courses share their edges, with one top face below the water.
    yield;const fascia=(color,lo,hi)=>part(stone,new T.CylinderGeometry(FR,FR,hi-lo,sides,1,true),color,0,FY+(lo+hi)/2,0);
    yield;fascia(white,-1.2,-.52);
    yield;fascia(tile,-.52,-.32);
    yield;fascia(white,-.32,-.23);
    yield;fascia(amber,-.23,-.17);
    yield;fascia(white,-.17,0);
    yield;flat(stone,new T.CircleGeometry(FR,sides),white,FY);
    yield;part(stone,new T.TorusGeometry(FR-.14,.15,10,sides),sand,0,FY,0).rotation.x=Math.PI/2;
    yield;rod(stone,white,0,FY+1.05,0,.3,2.1,.42);
    yield;part(stone,new T.CylinderGeometry(1.45,.55,.42,28),mint,0,FY+2.2,0);yield;ring(stone,amber,0,FY+2.41,0,1.43,.07).rotation.x=Math.PI/2;
    yield;rod(stone,white,0,FY+2.7,0,.18,.6);
    yield;part(stone,new T.CylinderGeometry(.78,.3,.3,24),tomato,0,FY+3.1,0);yield;ring(stone,white,0,FY+3.25,0,.76,.05).rotation.x=Math.PI/2;
    yield;ball(stone,amber,0,FY+3.38,0,.2);
    yield;for(let i=0;i<8;i++){yield;const a=i*Math.PI/4;yield;ball(stone,amber,3.02*Math.cos(a),FY+.08,3.02*Math.sin(a),.13,.09,.13)}
    // The opaque water discs are gone: the clear pool in fountain-kit.js covers both versions.
    yield;bake(stone).castShadow=false;
    // Paving: a two-tone rosette with teal and cream borders, and four curved grass beds on the
    // diagonals that leave the north, south, east and west approaches open. Flush; one baked mesh.
    // the beds bake separately so the kit can replace them and keep the paving.
    yield;const pave=group(g,FX,P,FZ),beds=group(g,FX,P,FZ);
    yield;for(let i=0;i<16;i++)flat(pave,new T.RingGeometry(FR+.3,6.4,6,1,i*Math.PI/8,Math.PI/8),i%2?sand:0xe9bf8f,.02);
    yield;flat(pave,new T.RingGeometry(FR,FR+.3,48),tile,.022);yield;flat(pave,new T.RingGeometry(6.4,6.65,64),white,.022);
    yield;for(let b=0;b<4;b++){
      yield;const mid=Math.PI/4+b*Math.PI/2;
      yield;flat(beds,new T.RingGeometry(4.36,6.05,14,1,mid-.46,.92),0xffe7ad,.036);
      yield;flat(beds,new T.RingGeometry(4.51,5.91,14,1,mid-.44,.88),0x376840,.045);
      yield;for(let k=0;k<11;k++){
        yield;const a=mid-.38+.076*k,r=4.93+.53*(k%2),x=r*Math.cos(a),z=-r*Math.sin(a);
        yield;const shrub=part(beds,new T.IcosahedronGeometry(1),k%2?0x228555:0x529639,x,.2,z);
        yield;shrub.scale.set(.52,.29,.51);
        yield;for(let j=0;j<5;j++){
          yield;const yaw=j*1.257+k*2.4;
          yield;const leaf=part(beds,new T.OctahedronGeometry(1),[0x16734d,0x49973d,0x8ec749][(k+j)%3],
            x+.22*Math.sin(yaw),.36+.05*(k%3),z+.22*Math.cos(yaw));
          yield;leaf.scale.set(.145,.39,.088);yield;leaf.rotation.set(.88,yaw,.14,'YXZ');
        }
        yield;if(k%2===0){
          yield;for(let j=0;j<5;j++){
            yield;const t=j*1.257;
            yield;const petal=part(beds,new T.IcosahedronGeometry(1),k%4?0xff6450:0xffac10,x+.135*Math.cos(t),.66+.07*Math.sin(t),z+.135*Math.sin(t));
            yield;petal.scale.set(.117,.09,.12);
          }
          yield;part(beds,new T.IcosahedronGeometry(.099),0xfff6b9,x,.715,z);
        }
      }
    }
    yield;const paved=bake(pave);yield;paved.castShadow=false;
    yield;bake(beds).castShadow=false;
    // Fountain.glb replaces the tiers, glazed trim and bed planting after it validates.
    yield;fountainArt(g,FX,P,FZ,[stone,beds,gardenTrim],finishAsset);
  }})();
  // Small rest stops in the gaps between the fountain circuit and outer guest paths.
  yield;const restStops=[],fightProps=[],seatStone=pavers.batch('Basin Plaza seating');
  yield;yield* (function*(){for(const [x,z,colour] of [[-14,-2,tile],[-12.7,17.8,tomato],[7.5,21,0x169ad1]]){
    yield;const nook=group(g,x,P,z),shade=sceneryShadows(live);
    yield;nook.rotation.y=Math.atan2(FX-x,FZ-z);
    yield;const yaw=nook.rotation.y,to=(a,b)=>[x+Math.cos(yaw)*a+Math.sin(yaw)*b,
      z-Math.sin(yaw)*a+Math.cos(yaw)*b];
    yield;const [ux,uz]=to(0,-.59);
    yield;shade.umbrella(ux,P+2.28,uz,1.74,.67,'Hub umbrellas');
    yield;shade.rod([ux,P,uz],[ux,P+2.98,uz],.064,'Hub umbrella poles',5);
    yield;for(const [lx,ly,lz,w,h,d] of [[0,.49,0,2.24,.10,.63],[0,.80,-.22,2.24,.17,.10],
      [0,1.00,-.22,2.24,.17,.10],[-.93,.26,0,.16,.52,.67],[.93,.26,0,.16,.52,.67]]){
      yield;const [wx,wz]=to(lx,lz);yield;shade.box(wx,P+ly,wz,w,h,d,'Hub benches',yaw);
    }
    // Cut the corners back around the pots. Lay in plaza coordinates so
    // the sandstone joints carry straight through each rotated seat.
    yield;const span=(a,da,b,db)=>seatStone.quad(
      to(a,-da),to(a,da),to(b,db),to(b,-db),P+.021,0xf3c892);
    yield;span(-2.12,.63,-1.6,1.22);
    yield;span(-1.6,1.22,1.6,1.22);
    yield;span(1.6,1.22,2.12,.63);
    // Warm timber slats and a small contact shade inside the existing pad.
    yield;const intact=group(nook);
    yield;salvageView.bindSite(restStops.length,intact,shade.build());
    yield;const shadow=flat(intact,new T.CircleGeometry(1,20),0xc4a06d,.034);
    yield;shadow.scale.set(1.45,.61,1);
    yield;const furnishings=group(intact);
    yield;const wood=[0xbb6534,0xd48743,0xe39c56];
    yield;for(const side of [-1,1]){
      yield;box(furnishings,white,side*.93,.27,0,.15,.54,.74);
      yield;box(furnishings,white,side*.93,.74,-.29,.12,.64,.11);
    }
    yield;for(let j=0;j<3;j++)box(furnishings,wood[j],0,.5,.22*(j-1),2.26,.105,.19);
    yield;for(const y of [.77,1])box(furnishings,y<1?wood[0]:wood[1],0,y,-.22,2.26,.19,.1);
    yield;for(const x of [-.97,.97]){
      yield;box(furnishings,0x70472c,x,.81,.01,.13,.1,.75);
      yield;box(furnishings,0x70472c,x,.67,.29,.1,.31,.09);
    }
    yield;rod(furnishings,white,0,1.46,-.59,.065,2.92);
    yield;for(let i=0;i<12;i++){
      yield;const a=i*Math.PI/6,c=i%2?white:colour;
      yield;part(furnishings,new T.CylinderGeometry(.12,1.78,.63,2,1,true,a,Math.PI/6),c,0,2.68,-.59);
      yield;part(furnishings,new T.CylinderGeometry(1.78,1.78,.16,2,1,true,a,Math.PI/6),c,0,2.285,-.59);
    }
    yield;rod(furnishings,amber,0,3.05,-.59,.115,.15);
    yield;for(const side of [-1,1]){
      yield;const px=side*1.62;
      yield;part(furnishings,new T.CylinderGeometry(.405,.31,.58,10),white,px,.29,.14);
      yield;part(furnishings,new T.CylinderGeometry(.43,.43,.13,10),tile,px,.55,.14);
      yield;for(let j=0;j<8;j++){
        yield;const a=j*Math.PI/4;
        yield;const leaf=part(furnishings,new T.SphereGeometry(1,5,4),[0x238756,0x61b83c,0x39a671][j%3],px+.26*Math.sin(a),.81,.14+.26*Math.cos(a));
        yield;leaf.scale.set(.115,.42+.11*(j%2),.078);yield;leaf.rotation.order='YXZ';yield;leaf.rotation.set(.77,a,0);
      }
      yield;for(let j=-1;j<=1;j++)part(furnishings,new T.IcosahedronGeometry(.127),j?amber:tomato,px+j*.16,1.15-.1*Math.abs(j),.16+j*.1);
    }
    yield;bake(furnishings).castShadow=false;
    yield;restStops.push({nook:intact,furnishings,colour,ux,uz});
  }})();
  yield;seatStone.draw(g);
  // One load for all three pads. Keep the fallback sets until every copy
  // is ready, including its own accent stripe on the matte canvas.
  // v0.422 import-first: keep the GLB's own Blender materials (Enamel.001, Sailcloth, Fittings); only the
  // genuine runtime needs remain (double-sided, no shadow casting, per-pad awning recolour below).
  yield;parkAsset('RestStop',model=>{
    model.traverse(m=>{
      if(!m.isMesh)return;
      m.material.side=T.DoubleSide;
      m.castShadow=false;
    });
    const sets=restStops.map(({colour})=>{
      if(colour===tomato)return model;
      const copy=model.clone(),paint=new T.Color(colour);
      copy.traverse(m=>{
        if(m.material?.name!=='Sailcloth')return;
        const src=m.geometry,geo=new T.BufferGeometry();
        geo.setIndex(src.index);
        for(const [key,attr] of Object.entries(src.attributes))
          geo.setAttribute(key,key==='color'?attr.clone():attr);
        const fabric=geo.attributes.color;
        for(let i=0;i<fabric.count;i++){
          // Papaya panels have low green. Leave the ivory gores untouched.
          if(fabric.getY(i)<.3)fabric.setXYZ(i,paint.r,paint.g,paint.b);
        }
        m.geometry=geo;
      });
      return copy;
    });
    restStops.forEach(({nook,furnishings},i)=>{
      nook.add(sets[i]);nook.remove(furnishings);
      const {ux,uz}=restStops[i];
      fightProps.push({prop:sets[i].getObjectByName('Parasol'),ux,uz,fade:0,base:1.46,top:3.9});
    });
  },'0.276.0-dev');
  // A shallow drinks window against the northwest berm, between the flume
  // columns. One baked fixture and a single sign, no actor or collision.
  yield;yield* (function*(){{
    yield;const stand=group(g,-21,P,-33.65),coral=0xe95546,aqua=0x098582;
    yield;stand.rotation.y=Math.atan2(21,41.65);
    // Both kiosk bodies are non-casters. Keep one inset silhouette through
    // the art swap, leaving the service window open between the posts.
    yield;const yaw=stand.rotation.y,c=Math.cos(yaw),s=Math.sin(yaw),family='Splash Sips';
    const point=(u,v)=>[stand.position.x+c*u+s*v,stand.position.z-s*u+c*v];
    const solid=(u,h,v,w,height,depth)=>{
      const [x,z]=point(u,v);
      shade.box(x,P+h,z,w,height,depth,family,yaw);
    };
    solid(0,.58,0,3.92,1.16,1.81);
    solid(0,1.18,.12,4.20,.15,2.20);
    solid(0,1.94,-.83,3.9,1.46,.14);
    for(const x of [-1.86,1.86])solid(x,1.98,.76,.13,1.60,.13);
    solid(0,3.42,.61,3.72,1,.13);
    // Follow the pitch of the striped roof on its centre plane.
    const dz=1.33*Math.cos(.2),dy=1.33*Math.sin(.2),mid=P+2.92;
    shade.slab([point(-2.28,.1-dz),point(-2.28,.1+dz),point(2.28,.1+dz),point(2.28,.1-dz)],
      [mid+dy,mid-dy,mid-dy,mid+dy],family);
    yield;box(stand,aqua,0,.58,0,3.96,1.16,1.85);
    yield;box(stand,navy,0,.11,0,4,.22,1.88);
    yield;for(let i=-8;i<=8;i++)box(stand,i%2?0x26b6ad:0x1ba69e,i*.226,.61,.94,.212,.78,.06);
    yield;box(stand,amber,0,1.03,.97,4,.12,.12);
    yield;box(stand,white,0,1.18,.12,4.25,.19,2.25);
    yield;box(stand,blue,0,1.94,-.83,3.94,1.5,.18);
    yield;for(const x of [-1.86,1.86])box(stand,white,x,1.98,.76,.16,1.64,.16);
    // Striped sloping awning with a rounded valance.
    yield;for(let i=-5;i<=5;i++){
      yield;const x=i*.42,c=i%2?coral:white;
      yield;box(stand,c,x,2.92,.1,.422,.16,2.72).rotation.x=.2;
      yield;box(stand,c,x,2.58,1.41,.422,.18,.13);
      yield;part(stand,new T.CylinderGeometry(.21,.21,.13,12),c,x,2.51,1.41).rotation.x=Math.PI/2;
    }
    // Fruit dispensers, striped cups and a little chalk menu.
    yield;for(let j=0;j<3;j++){
      yield;const x=-1.34+.55*j,colour=[0xffad1e,0xff6984,0x9ad942][j];
      yield;rod(stand,navy,x,1.41,-.21,.25,.27);
      yield;rod(stand,colour,x,1.82,-.21,.24,.56);
      yield;rod(stand,white,x,2.12,-.21,.26,.08);
      yield;box(stand,steel2,x,1.58,.08,.08,.09,.22);
      yield;rod(stand,white,.42+j*.28,1.46,.73,.115,.36,.085);
      yield;rod(stand,coral,.42+j*.28,1.47,.73,.11,.1);
    }
    yield;box(stand,amber,1.04,1.89,-.63,1.3,1.15,.13);
    yield;box(stand,navy,1.04,1.89,-.55,1.18,1.03,.06);
    yield;for(let i=0;i<3;i++){
      yield;box(stand,white,.9,2.19-i*.29,-.5,.66,.052,.03);
      yield;box(stand,amber,1.4,2.19-i*.29,-.5,.18,.08,.03);
    }
    yield;box(stand,white,0,3.42,.61,3.77,1.04,.17);
    yield;const fallback=bake(stand);yield;fallback.castShadow=false;
    yield;const art=document.createElement('canvas');yield;art.width=768;yield;art.height=192;
    yield;const ctx=art.getContext('2d');
    yield;ctx.fillStyle='#0b4767';yield;ctx.fillRect(0,0,768,192);
    yield;ctx.fillStyle='#ffd353';yield;ctx.beginPath();yield;ctx.arc(104,90,65,0,Math.PI*2);yield;ctx.fill();
    yield;ctx.strokeStyle='#fff6d4';yield;ctx.lineWidth=6;
    yield;for(let k=0;k<8;k++){
      yield;const a=k*Math.PI/4;yield;ctx.beginPath();yield;ctx.moveTo(104,90);yield;ctx.lineTo(104+56*Math.cos(a),90+56*Math.sin(a));yield;ctx.stroke();
    }
    yield;ctx.strokeStyle='#37dccc';yield;ctx.lineWidth=14;yield;ctx.beginPath();yield;ctx.moveTo(0,144);
    yield;for(let k=0;k<4;k++)ctx.quadraticCurveTo(k*52+26,k%2?172:116,k*52+52,144);
    yield;ctx.stroke();
    yield;ctx.fillStyle='#fff6d4';yield;ctx.font='italic 900 92px system-ui';yield;ctx.fillText('Splash Sips',212,127,529);
    yield;const map=new T.CanvasTexture(art);yield;map.colorSpace=T.SRGBColorSpace;
    yield;part(stand,new T.PlaneGeometry(3.61,.9),new T.MeshBasicMaterial({map}),0,3.42,.706).castShadow=false;
    // Retain the original logo, berm berth, cant and fit. No new service or
    // wall collider: all old clearing and nearby slide supports stay unchanged.
    yield;parkAsset('SplashSips',kit=>{
      const body=kit.getObjectByName('SplashSipsBody');
      if(!body?.isMesh||!body.geometry.attributes.color||!body.material.isMeshStandardMaterial)return;
      kit.name='Splash Sips fitted kiosk';
      fitSipsCounter(body);
      body.castShadow=false;body.receiveShadow=true;
      stand.add(kit);fallback.visible=false;fallback.removeFromParent();fallback.geometry.dispose();
    },'splash-sips-v1');
  }})();
  yield;const updateStatus=restorationBoard(live,d,P);
  // Hub concession circle. Keep the paving independent of the six
  // breakable sites and their existing shadow, fade and salvage bindings.
  yield;yield* (function*(){{
    yield;const r=d.reserves.find(o=>o.kind==='stalls'),stalls=group(g,r.x,P,r.z),pink=0xff7aa8,cone=0xe9bf8f,sky=0x3fa9f5;
    yield;const pad=group(stalls);
    yield;concessionPaving(pad,pavers,r.r);
    yield;const seats=group(stalls),tables=[group(seats),group(seats)];
    yield;tables.forEach((item,i)=>salvageView.bindSite(i+3,item));
    yield;const shade=(seatsFallback,x,z,c,ch)=>{
      rod(seatsFallback,white,x,.71,z,.46,.06);rod(seatsFallback,navy,x,.36,z,.05,.7);
      for(let i=0;i<3;i++){const a=i*2.09+.5;rod(seatsFallback,ch[i%ch.length],x+.78*Math.cos(a),.22,z+.78*Math.sin(a),.2,.44)}
      rod(seatsFallback,white,x,1.18,z,.04,1.0);
      for(let i=0;i<10;i++)part(seatsFallback,new T.CylinderGeometry(.04,1.25,.45,2,1,true,i*Math.PI/5,Math.PI/5),i%2?white:c,x,1.92,z);
      ball(seatsFallback,white,x,2.17,z,.09);
    };
    yield;shade(tables[0],-1.9,2.7,tomato,[amber,mint]);yield;shade(tables[1],1.9,2.4,sky,[tomato,amber]);
    yield;const backups=tables.map(tab=>bake(tab));
    yield;parkAsset('ConcessionSeating',kit=>{
      const art=kit.getObjectByName('Concession Seating')||kit.getObjectByName('Concession_Seating');
      if(!art?.isMesh||!art.geometry.attributes.color||!art.material.isMeshStandardMaterial)return;
      picnicPair(art).forEach((m,i)=>{
        m.castShadow=m.receiveShadow=true;tables[i].add(m);
        fightProps.push({prop:m,ux:r.x+(i?1.9:-1.9),uz:r.z+(i?2.4:2.7),fade:0,base:.78,top:2.62,radius:1.52});
        backups[i].removeFromParent();backups[i].geometry.dispose();
      });
    },'basin-concession-seating-a');
    yield;const glaze=planterMaterial();
    yield;for(const [i,x] of [-4.1,4.1].entries()){
      yield;const pot=group(stalls,x,0,-2.2);yield;pot.name='Floor pot '+i;
      yield;part(pot,concessionPot(Math.sign(x)),glaze);
      yield;salvageView.bindSite(7+i,pot);
    }
    yield;const kiosk=(x,z,turn,body,band,roof,text)=>{
      const k=group(stalls,x,0,z);k.rotation.y=turn;
      box(k,white,0,.1,0,2.7,.2,1.9,.06);box(k,body,0,.75,0,2.4,1.1,1.5,.12);box(k,band,0,1.08,.01,2.44,.18,1.52);
      box(k,sand,0,1.36,.08,2.62,.08,1.72,.03);
      for(const [px,pz] of [[-1.15,-.65],[1.15,-.65],[-1.15,.65],[1.15,.65]])rod(k,white,px,2,pz,.055,1.25);
      box(k,roof,0,2.68,0,2.84,.2,1.96,.08);
      // Striped awning over the counter, with a scalloped edge.
      for(let i=0;i<7;i++){const s=box(k,i%2?white:roof,-1.2+i*.4,2.4,1.35,.4,.05,.85);s.rotation.x=.42}
      for(let i=0;i<7;i++)ball(k,i%2?white:roof,-1.2+i*.4,2.2,1.76,.2,.09,.1);
      return k;
    };
    yield;const floaties=kiosk(-2.5,-2.3,.28,mint,amber,tomato,'FLOATIES');
    yield;ring(floaties,amber,0,3.6,0,.68,.27);yield;for(let i=0;i<4;i++){yield;const a=i*Math.PI/2+.4;yield;box(floaties,white,.68*Math.cos(a),3.6+.68*Math.sin(a),0,.2,.2,.58,.06).rotation.z=a}
    yield;ball(floaties,0xffd84a,-1.05,3.02,.3,.26,.22,.3);yield;ball(floaties,0xffd84a,-.86,3.28,.42,.15);yield;ball(floaties,tomato,-.72,3.26,.5,.07,.04,.08);
    yield;const snow=kiosk(2.5,-2.5,-.28,sky,white,pink,'SNO CONES');
    yield;part(snow,new T.CylinderGeometry(.5,.04,1.15,16),cone,0,3.35,0);yield;ball(snow,pink,0,4.05,0,.6,.48,.6);yield;ball(snow,0x8fd8ff,.22,4.32,.25,.28);yield;ball(snow,tomato,-.1,4.55,0,.13);
    yield;for(const k of [floaties,snow])bake(k);
    yield;for(const [k,text] of [[floaties,'FLOATIES'],[snow,'SNO CONES']])label(k,text,0,2.68,1.0,2.3,.46,'#134375').castShadow=false;
    // Replace exactly the two display huts, not their plaza, umbrella set,
    // the neighbouring food court, or any physics. Keep the existing poses.
    yield;salvageView.bindSite(5,floaties);yield;salvageView.bindSite(6,snow);
    yield;parkAsset('HubConcessions',root=>{
      const pairs=[[floaties,root.getObjectByName('Floaties')],[snow,root.getObjectByName('Snow')]];
      if(pairs.some(([,m])=>!m?.isMesh||!m.geometry.attributes.color||!m.material.isMeshStandardMaterial))return;
      const swap=new T.Group();swap.name='Hub concession kiosks';
      for(const [prev,m] of pairs){
        m.removeFromParent();m.position.copy(prev.position);m.quaternion.copy(prev.quaternion);
        m.castShadow=m.receiveShadow=true;
        swap.add(m);salvageView.bindSite(prev===floaties?5:6,m);
        fightProps.push({prop:m,ux:r.x+m.position.x,uz:r.z+m.position.z,fade:0,base:0,top:4.9});
      }
      kiosks.huts(pairs[0][1],pairs[1][1]);
      stalls.add(swap);
      for(const [prev] of pairs){
        prev.removeFromParent();prev.traverse(o=>{if(o.isMesh)o.geometry.dispose()});
      }
    },'concessions-v1');
  }})();
  // Pools: Palm runout (west) and the walk-in wave pool (east) with its beach.
  yield;const splashdown=waterSurface(benchTag(group(live,-O,0,0),'basin'),d.runout);
  yield;{
    yield;const o=d.pools.runout,w=d.runout;
    // The floor is drawn straight from greybox.js floorAt (the profile collision and wading use):
    // a side profile sampled every 0.25 and extruded across the pool's width.
    yield;const west=o.cx-o.w/2,east=o.cx+o.w/2,F=o.profile,at=u=>o.floorAt(o.lip+u);
    yield;const shape=new T.Shape();yield;shape.moveTo(west,o.deep-1);
    yield;for(let x=west;x<east;x+=.25)shape.lineTo(x,o.floorAt(x));
    yield;shape.lineTo(east,P);yield;shape.lineTo(east,o.deep-1);yield;shape.closePath();
    yield;const floor=part(g,new T.ExtrudeGeometry(shape,{depth:o.d,bevelEnabled:false,curveSegments:1}),palette.runoutFloor,0,0,o.cz-o.d/2);
    yield;floor.receiveShadow=true;
    // Marks: the ramp foot, the shelf edge (where the ramp meets the waist-deep shelf) and the skim end.
    yield;for(const [u,c] of [[F.basin,white],[F.ramp,0x57b9d0],[F.settle,amber]])box(g,c,o.lip+u,at(u)+.03,o.cz,.3,.05,o.d-.6);
    yield;for(const side of [-1,1]){
      yield;const edge=o.cz+side*o.d/2;
      yield;box(g,white,o.cx,P+.02,edge+side*.25,o.w+.96,.06,.5);
      yield;for(let i=0;i<Math.floor(o.w/2);i++)box(g,i%3?0x008986:amber,west+1+i*2,P+.06,edge+side*.26,1.7,.04,.25);
      yield;box(g,white,o.cx+side*(o.w/2+.25),P+.02,o.cz,.5,.06,o.d);
    }
  }
  yield;yield* (function*(){{
    // Trace the flared beach exactly. Each cross-section has one north and one
    // south bank. Include the floor slope changes so the sand meets the paving.
    yield;const o=d.pools.wave,w=d.wave,pos=[],col=[],uv=[],c=new T.Color();
    // World-scale joints continue down the ramp, independent of the changing
    // span of each row. One mipmapped repeat, no moving decal above the floor.
    yield;const tile=document.createElement('canvas');yield;tile.width=tile.height=512;
    yield;const ctx=tile.getContext('2d');
    yield;ctx.fillStyle='#abaeac';yield;ctx.fillRect(0,0,512,512);
    yield;for(let row=0;row<8;row++)for(let j=-1;j<8;j++){
      const x=j*64+(row%2)*32,y=row*64;
      const v=231+((j+8)*13+row*19)%8*3;
      ctx.fillStyle='rgb('+v+','+v+','+v+')';ctx.fillRect(x+1,y+1,62,62);
      ctx.fillStyle='rgba(255,255,255,.65)';ctx.fillRect(x+1,y+1,62,2);
      ctx.fillStyle='rgba(82,74,61,.13)';ctx.fillRect(x+1,y+61,62,2);
    }
    yield;const lining=new T.CanvasTexture(tile);yield;lining.colorSpace=T.SRGBColorSpace;
    yield;lining.wrapS=lining.wrapT=T.RepeatWrapping;yield;lining.anisotropy=4;
    yield;const finish=[[o.shore,0xeacb99],[o.waterU-3,0xffe3ae],[o.waterU,0xdfb97e],
      [o.waterU+2.8,0xb5e5cf],[o.waterU+9,0x69d4ce],[o.deepTo,0x3797a5]]
      .map(([u,hex])=>[u,new T.Color(hex)]);
    yield;const stations=[...new Set([...o.sections.map(q=>q[0]),...finish.map(q=>q[0])])].sort((a,b)=>a-b);
    function rowAt(u){
      let k=1;
      while(k<finish.length-1&&u>finish[k][0])k++;
      const [a,start]=finish[k-1],[b,end]=finish[k];
      const tint=start.clone().lerp(end,Math.max(0,Math.min(1,(u-a)/(b-a))));
      return [1,2].map(side=>{
        const v=o.edge(u,side),[x,z]=o.point(u,v);
        return {x,y:o.depth(x,z),z,u,v,tint};
      });
    }
    // These arrays stay private through the build. Yield between floor rows
    // and lining quads while keeping each group of six corners together.
    yield;let prev=rowAt(stations[0]);
    yield;for(const u of stations.slice(1)){
      yield;const next=rowAt(u);
      for(const q of [prev[0],next[1],next[0],prev[0],prev[1],next[1]]){
        pos.push(q.x,q.y,q.z);uv.push(q.u/10,q.v/10);col.push(q.tint.r,q.tint.g,q.tint.b);
      }
      prev=next;
    }
    // Return the pool tile up the actual cutout. Arc length and elevation
    // give square tiles, half the floor module, even at the tight bends.
    // Close on a whole texture repeat. No band pinned to a moving waterline.
    yield;const rim=o.poly,dist=[0];
    yield;rim.forEach(([x,z],i)=>{
      const [nx,nz]=rim[(i+1)%rim.length];
      dist.push(dist[i]+Math.hypot(nx-x,nz-z));
    });
    yield;const repeat=dist.at(-1)/Math.round(dist.at(-1)/5);
    yield;const courses=[[0,0x317b85],[o.deepFloor,0x3797a5],[P-1.25,0x74c6c4],
      [P-.625,0xa2dcd1],[P,0xffe9c5]];
    yield;for(let i=0;i<rim.length;i++){
      // The waterfall skin runs in reverse order along the head of the
      // pool. Keep lining intact outside its two curved shoulders.
      yield;if(i>=dryReach.tileEnds[1]&&i<dryReach.tileEnds[0])continue;
      yield;for(let k=1;k<courses.length;k++){
        yield;for(const [j,h] of [[i,k-1],[i,k],[i+1,k],[i,k-1],[i+1,k],[i+1,k-1]]){
          const [x,z]=rim[j%rim.length],[y,tone]=courses[h];
          pos.push(x,y,z);uv.push(dist[j]/repeat,1+(y-P)/5);
          c.setHex(tone);col.push(c.r,c.g,c.b);
        }
      }
    }
    // Continue that same lining around the Palm runout notch. The apron
    // rises flush at the east end. Carry U through both west corners and
    // let the actual sloping bed occlude the lower courses.
    yield;{
      yield;const R=d.pools.runout,west=R.cx-R.w/2+.012,east=R.cx+R.w/2;
      yield;const north=R.cz-R.d/2+.012,south=R.cz+R.d/2-.012;
      yield;const corners=[[east,north],[west,north],[west,south],[east,south]];
      yield;let u=0;
      yield;for(let i=1;i<corners.length;i++){
        yield;const [ax,az]=corners[i-1],[bx,bz]=corners[i],end=u+Math.hypot(bx-ax,bz-az);
        yield;for(let k=2;k<courses.length;k++){
          yield;for(const [far,h] of [[0,k-1],[0,k],[1,k],[0,k-1],[1,k],[1,k-1]]){
            const [y,tone]=courses[h];
            pos.push(far?bx:ax,y,far?bz:az);
            uv.push((far?end:u)/5,1+(y-P)/5);
            c.setHex(tone);col.push(c.r,c.g,c.b);
          }
        }
        yield;u=end;
      }
    }
    yield;const geo=new T.BufferGeometry();
    yield;geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    yield;geo.setAttribute('color',new T.Float32BufferAttribute(col,3));
    yield;geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));yield;geo.computeVertexNormals();
    // Keep vertex colours out of the solid-colour scenery bake.
    yield;const floor=part(live,geo,new T.MeshLambertMaterial({vertexColors:true,map:lining}));yield;floor.castShadow=false;
    // One indexed skin. The same phase drives the water, riders and beach.
    yield;const W=o.waves,surface0=w.surface,rows=W.rows,cols=W.columns,index=[],positions=[],shades=[];
    // One budget check per 33-vertex row. Preserve the exact index order.
    yield;for(const {u,lo,hi,base} of rows){
      yield;for(let j=0;j<=cols;j++){
        const [x,z]=o.point(u,lo+(hi-lo)*j/cols),k=base+j;
        positions.push(x,surface0,z);shades.push(1,1,1,1);
        if(base&&j)index.push(k-cols-2,k-cols-1,k,k-cols-2,k,k-1);
      }
    }
    yield;const skin=new T.BufferGeometry();
    yield;const xyz=new T.Float32BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage);
    yield;const rgb=new T.Float32BufferAttribute(shades,4).setUsage(T.DynamicDrawUsage);
    yield;skin.setIndex(index);yield;skin.setAttribute('position',xyz);yield;skin.setAttribute('color',rgb);
    // The authored X/Z grid never changes. Upload the exact Float32 height
    // separately and retain the original CPU position array for contact and
    // normal calculations. The vertex shader substitutes only local Y.
    yield;const heights=new T.Float32BufferAttribute(new Float32Array(xyz.count).fill(surface0),1).setUsage(T.DynamicDrawUsage);
    yield;skin.setAttribute('waveY',heights);

    yield;waterMat.color.setHex(0xffffff);yield;waterMat.vertexColors=true;yield;waterMat.opacity=.78;yield;waterMat.depthWrite=false;
    // Mipmapped surface glints, world-space so the widening fan of
    // the ramp never stretches them into parallel rows. No wave motion.
    yield;const rippleTile=document.createElement('canvas');yield;rippleTile.width=rippleTile.height=256;
    yield;const ink=rippleTile.getContext('2d');
    yield;ink.fillStyle='#dbebeb';yield;ink.fillRect(0,0,256,256);
    yield;for(let i=0;i<260;i++){
      yield;const x=(i*107.3)%256,y=(i*i*1.53)%256,l=4+6*Math.sin(i*47)**2,cy=6*Math.sin(i),ey=3*Math.cos(i);
      yield;ink.strokeStyle=i%3?'#ffffff8c':'#68aaa580';yield;ink.lineWidth=.65+.95*Math.sin(i*2)**2;
      // The curve lies inside its control hull. Two pixels cover the
      // <=1.6px stroke and antialiasing; omit only fully clipped copies.
      const low=Math.min(0,cy,ey)-2,high=Math.max(0,cy,ey)+2;
      yield;for(const dx of [-256,0,256])for(const dy of [-256,0,256]){
        if(x+dx+l+2<0||x+dx-l-2>256||y+dy+high<0||y+dy+low>256)continue;
        ink.beginPath();ink.moveTo(x+dx-l,y+dy);
        ink.quadraticCurveTo(x+dx,y+dy+cy,x+dx+l,y+dy+ey);ink.stroke();
      }
    }
    yield;const marks=new T.CanvasTexture(rippleTile);yield;marks.wrapS=marks.wrapT=T.RepeatWrapping;
    yield;marks.colorSpace=T.SRGBColorSpace;yield;marks.anisotropy=4;yield;waterMat.map=marks;
    yield;const tex=[];
    yield;for(let i=0;i<xyz.count;i++){
      if(i%128===0)yield;
      const x=xyz.getX(i),z=xyz.getZ(i);
      tex.push((z+.2*x+.32*Math.sin(x+z*.35))/10,(x-.2*z+.26*Math.cos(z))/9);
    }
    yield;skin.setAttribute('uv',new T.Float32BufferAttribute(tex,2));
    yield;const surface=part(live,skin,waterMat);yield;surface.castShadow=false;
    yield;const quietDeep=new T.Color(0x006577),quietShore=new T.Color(0x60e6df);
    yield;const blueWater=new T.Color(0x099ac5),shallows=new T.Color(0x48dddb),foam=new T.Color(0xe1ffff);
    // The same translucent skin fades over damp paving ahead of the toe.
    // Only the thin film follows the slope. The quiet basin stays level.
    yield;const fade=x=>Math.max(0,Math.min(1,x));
    yield;const wetStone=new T.Color(0x90552f),aqua=new T.Color(0x8ad7bf);
    // Local foam density on the existing connected water triangles. A
    // mipmapped turbulence tile breaks the edge into lacy pools of bubbles.
    yield;const density=new T.BufferAttribute(new Float32Array(xyz.count),1).setUsage(T.DynamicDrawUsage);
    yield;skin.setAttribute('aeration',density);
    yield;const grain=new Uint8Array(128*128),clock={value:0},quietTime={value:0};
    // Signed distance up the real ramp, measured in the same frame as W.edge.
    yield;const beachLine={value:new T.Vector3(-o.waveDir[0],-o.waveDir[1],o.along(0,0)-o.waterU)};
    function grainCached(grain){
      // Each lattice hash depends only on its integer grid coordinates.
      // Reuse the exact Float64 hash, keeping the original interpolation
      // and octave summation order; the mipmapped foam bytes stay identical.
      const octaves=[16,8,4,2,1].map(size=>{
        const side=128/size,table=new Float64Array(side*side);
        for(let y=0;y<side;y++)for(let x=0;x<side;x++)
          table[y*side+x]=((Math.sin(x*73+y*161+size)*4587.3)%1+1)%1;
        return {size,side,table,weight:Math.sqrt(size)};
      });
      for(let j=0;j<128;j++)for(let i=0;i<128;i++){
        let n=0;
        for(const {size,side,table,weight} of octaves){
          const x=Math.floor(i/size),y=Math.floor(j/size),u=i/size-x,v=j/size-y;
          const y0=y*side,y1=((y+1)%side)*side,x1=(x+1)%side;
          n+=((1-u)*((1-v)*table[y0+x]+v*table[y1+x])+u*((1-v)*table[y0+x1]+v*table[y1+x1]))*weight;
        }
        grain[j*128+i]=n*22.6;
      }
    }
    yield;grainCached(grain);
    yield;const bubbles=new T.DataTexture(grain,128,128,T.RedFormat);
    yield;bubbles.wrapS=bubbles.wrapT=T.RepeatWrapping;yield;bubbles.magFilter=T.LinearFilter;
    yield;bubbles.generateMipmaps=true;yield;bubbles.minFilter=T.LinearMipMapLinearFilter;yield;bubbles.needsUpdate=true;
    yield;waterMat.onBeforeCompile=s=>{
      s.uniforms.quietTime=quietTime;s.uniforms.beachLine=beachLine;
      s.uniforms.rollerTime=clock;s.uniforms.cells={value:bubbles};
      s.vertexShader='attribute float aeration; attribute float waveY; varying vec3 breaker;\n'+s.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n transformed.y=waveY; breaker=vec3(position.xz,aeration);');
      s.fragmentShader='varying vec3 breaker; uniform float quietTime; uniform vec3 beachLine; uniform sampler2D cells; uniform float rollerTime;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
        float beach=dot(vec3(breaker.xy,1.),beachLine);
        float aa=min(.18,fwidth(beach)*.7);
        if(quietTime>=0. && beach<1.8){
          float v=breaker.y, t=quietTime;
          float shore=beach+.43*sin(.87*v+.37)+.19*cos(1.33*v)+.26*sin(.44*v+2.);
          float drift=.105*sin(1.28*t+v*.76)+.047*sin(2.41*v-t*1.51);
          float d=shore+drift+.04*sin(5.7*v+.8*t);
          float cover=smoothstep(-.062-aa,.062+aa,d);
          float wet=smoothstep(-.47,-.09,shore);
          float shine=1.-smoothstep(.015,.115+aa,abs(d-.075));
          outgoingLight=mix(vec3(.21,.106,.045),outgoingLight,cover);
          outgoingLight+=shine*vec3(.07,.11,.1)*(.72+.28*sin(1.56*v-t));
          diffuseColor.a=mix(.235*wet,diffuseColor.a,cover);
        }else if(breaker.z>0.01){
          vec2 uvw=breaker.xy+rollerTime*vec2(.936,-.352);
          float a=texture2D(cells,uvw*.22).r;
          float b=texture2D(cells,uvw.yx*.65+vec2(.07*rollerTime,a*.21)).r;
          float f=smoothstep(.64,1.28,breaker.z+1.18*(a-.47)+.78*(b-.45));
          outgoingLight=mix(outgoingLight,vec3(.84,.98,1.)*(.79+.42*b),f);
          diffuseColor.a=mix(diffuseColor.a,.96,f);
        }
        #include <opaque_fragment>`);
    };
    // Optional GPU optics pilot. The stock CPU material stays unmodified
    // and remains the default route. Allocate attributes lazily on first
    // measured GPU use, not at startup or for normal gameplay.
    yield;let opticsMaterial=null,opticsUniforms=null,fullOpticsMaterial=null,fullOpticsUniforms=null,fullMask=null;
    yield;const sample={};
    yield;let wasActive;
    // v0.431: the same formulas as v0.430, with the per-vertex terms that never change (pool coordinates, scallop,
    // sheen, row tint, side margin) hoisted out of the frame loop, raw typed-array access instead of attribute
    // accessors, the crest bend reused from W.sample, and an exact raw-array copy of computeVertexNormals.
    // tests/wave-perf.mjs checks positions, colours, aeration and normals bit-for-bit against the v0.430 routine.
    yield;const PX=xyz.array,PH=heights.array,PC=rgb.array,PD=density.array,NV=xyz.count;
    yield;const vAt=new Float64Array(NV),crossAt=new Float64Array(NV),marginAt=new Float64Array(NV),scallopAt=new Float64Array(NV),sheenAt=new Float64Array(NV);
    yield;const tint=rows.map(({amp})=>{const k=new T.Color().copy(shallows).lerp(blueWater,Math.min(1,amp*1.3));return [k.r,k.g,k.b]});
    yield;for(const {u,base,lo,hi} of rows)for(let j=0;j<=cols;j++){
      const k=base+j,v=PX[3*k+2],cross=lo+(hi-lo)*j/cols;
      vAt[k]=v;crossAt[k]=cross;marginAt[k]=Math.min(cross-lo,hi-cross);
      scallopAt[k]=.61*Math.sin(v*.87+.37)+.29*Math.cos(v*1.33)+.34*Math.sin(v*.44+2);
      const sheen=.5+.5*Math.sin(v*2.19+1.5*Math.sin(u*2.4)+u*4.3);sheenAt[k]=.966+.096*sheen**4;
    }
    // Conservative visible patch update. Keep the full one-ring normal halo. Heights in active ordinary
    // play are in [base, base + 4], or the fixed bed plus at most .163m.
    yield;const wavePatchBoxes=[],wavePatchBits=new Uint8Array(NV);
    yield;const wavePatchFrustum=new T.Frustum(),wavePatchMatrix=new T.Matrix4(),patchPoint=new T.Vector3();
    yield;let patchMask=null,patchT=0,patchAmount=0,patchEdge=0,patchBack=0,patchSoak=0;
    yield;let patchLo=0,patchHi=NV,normalRangeReady=false;
    // Every surface write is within the patch mask. Preserve pending ranges
    // across multiple updates before one render, including a pending full
    // update; Three clears these only when the GPU buffer has been updated.
    function waveRange(attr,lo,hi){
      if(hi<=lo)return;
      let start=lo*attr.itemSize,end=hi*attr.itemSize;
      for(const r of attr.updateRanges){start=Math.min(start,r.start);end=Math.max(end,r.start+r.count)}
      attr.clearUpdateRanges();attr.addUpdateRange(start,end-start);attr.needsUpdate=true;
    }

    yield;const lookupSample={};
    yield;for(let r=0;r<rows.length-1;r+=8)for(let j=0;j<cols;j+=8){
      yield;const r1=Math.min(rows.length-1,r+8),j1=Math.min(cols,j+8),box=new T.Box3();
      yield;for(let i=r;i<=r1;i++)for(let k=j;k<=j1;k++){
        const at=(rows[i].base+k)*3;
        patchPoint.set(PX[at],Math.min(surface0,rows[i].floorY)-.25,PX[at+2]);box.expandByPoint(patchPoint);
        patchPoint.y=Math.max(surface0+4,rows[i].floorY+.25);box.expandByPoint(patchPoint);
      }
      yield;box.expandByScalar(.004);yield;wavePatchBoxes.push({r,r1,j,j1,box});
    }
    // Row slabs conservatively union the already certified moving-water patch bounds.
    // Full GPU geometry can omit contiguous out-of-frustum rows without touching
    // any vertex attribute, shader sample, triangle order or CPU fallback.
    yield;const waveRowSlabs=[],waveRowBound=new T.Box3();
    yield;for(const patch of wavePatchBoxes){
      waveRowBound.union(patch.box);const last=waveRowSlabs[waveRowSlabs.length-1];
      if(last&&last.r===patch.r)last.box.union(patch.box);
      else waveRowSlabs.push({r:patch.r,r1:patch.r1,box:patch.box.clone()});
    }
    function fullWaveRange(camera){
      if(!camera||surface.material!==fullOpticsMaterial||!fullOpticsMaterial||!regularWaveGrid||!(patchAmount>0&&patchAmount<=1)||!Number.isFinite(patchT)||Math.abs(patchT)>=1e7||globalThis.__waveDrawRange===false){skin.setDrawRange(0,Infinity);return}
      surface.updateWorldMatrix(true,false);camera.updateMatrixWorld();
      wavePatchMatrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(surface.matrixWorld);
      if(!wavePatchMatrix.elements.every(Number.isFinite)){skin.setDrawRange(0,Infinity);return}
      wavePatchFrustum.setFromProjectionMatrix(wavePatchMatrix);
      if(!wavePatchFrustum.intersectsBox(waveRowBound)){skin.setDrawRange(0,0);return}
      let lo=rows.length-1,hi=0;
      for(const slab of waveRowSlabs)if(wavePatchFrustum.intersectsBox(slab.box)){lo=Math.min(lo,slab.r);hi=Math.max(hi,slab.r1)}
      if(hi<=lo){skin.setDrawRange(0,0);return}
      if(hi-lo>=(rows.length-1)*.8){skin.setDrawRange(0,Infinity);return}
      skin.setDrawRange(lo*cols*6,(hi-lo)*cols*6);
    }
    yield;const wavePatchActive=new Uint16Array(wavePatchBoxes.length);
    function wavePatchMask(camera){
      surface.updateWorldMatrix(true,false);camera.updateMatrixWorld();
      wavePatchFrustum.setFromProjectionMatrix(wavePatchMatrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(surface.matrixWorld));
      let n=0,hidden=0;const terrain=globalThis.__waveTerrainPilot!==false&&waveTerrain?.begin(camera,surface);
      for(let i=0;i<wavePatchBoxes.length;i++)if(wavePatchFrustum.intersectsBox(wavePatchBoxes[i].box)){
        if(terrain&&waveTerrain.hides(wavePatchBoxes[i].box)){hidden++;continue}
        wavePatchActive[n++]=i;
        if(n>=wavePatchBoxes.length*.80)return null;
      }
      globalThis.__waveTerrainHidden=hidden;
      wavePatchBits.fill(0);
      for(let i=0;i<n;i++){const {r,r1,j,j1}=wavePatchBoxes[wavePatchActive[i]];
        const c0=Math.max(0,j-1),c1=Math.min(cols,j1+1);
        for(let i=Math.max(0,r-1);i<=Math.min(rows.length-1,r1+1);i++)wavePatchBits.fill(1,rows[i].base+c0,rows[i].base+c1+1);
      }
      let count=0,lo=NV,hi=0;
      for(let k=0;k<NV;k++)if(wavePatchBits[k]){count++;if(lo===NV)lo=k;hi=k+1}
      patchLo=lo;patchHi=hi;return count<NV*.80?wavePatchBits:null;
    }
    // Only foam/waterfall contact reads the rendered height attribute.
    // Off-frustum vertices still have the exact current Float32 height on demand.
    const heightAttribute={getY(k){
      if(!patchMask||patchMask[k]||!Number.isInteger(k)||k<0||k>=NV)return xyz.getY(k);
      const {u,floorY}=rows[Math.floor(k/(cols+1))],swell=W.sample(u,crossAt[k],patchT,patchAmount,marginAt[k],lookupSample);
      const wash=Math.min(1,(o.waterU-patchEdge)/1.2)*fade((o.waterU+1.6-u)/1.6);
      const wet=u-patchEdge+scallopAt[k]*patchSoak+lookupSample.bend*wash;
      const film=wash*fade(wet+.2)*(.053+.11*(1-patchBack)*Math.max(0,1-Math.abs(wet-.6)/1.5));
      return Math.fround(Math.max(surface0+swell,floorY+.015+film));
    }};
    function startGpuOptics(full=false){
      if(full?fullOpticsMaterial:opticsMaterial)return;
      const gpuWave={flag:{value:1},time:{value:0},amount:{value:0},edge:{value:0},phase:{value:0},since:{value:0},stain:{value:1},
        geometry:{value:new T.Vector4(o.waterU,W.start,W.end,W.spacing)},params:{value:new T.Vector4(W.speed,W.runUp,W.upShare,5.2)},
        foam:{value:foam},aqua:{value:aqua},wetStone:{value:wetStone},wetSand:{value:new T.Color(0x52321a)},trig:{value:new T.Vector4()},local:{value:new T.Vector3()}};
    const gpuOpticsShader=`
      attribute vec4 wavePack0; attribute vec2 wavePack1; attribute vec3 waveTint;
      uniform float waveGPU,waveTime,waveAmount,waveEdge,wavePhase,waveSince,waveStain;
      uniform vec4 waveGeom,waveParams,waveTrig; uniform vec3 waveLocal;
      uniform vec3 waveFoamColor,waveAqua,waveStone,waveSand;
      float wf(float x){return clamp(x,0.,1.);}
      float we(float x){x=wf(x);return x*x*(3.-2.*x);}
      float wb(float v,float age){return .39*sin(.34*v+waveTrig.x-.83*age)+.14*sin(.66*v+waveTrig.y+.62*age);}
      float ws(float u,float cross,float sc,float t,float p,float amount,float soak,float bend){
        float R=waveParams.y*amount;
        if(R<=0.)return 0.;
        float b=bend,age=0.,reach=1.;
        for(int i=0;i<2;i++){
          float need=(-.3+waveGeom.x-u-sc*soak-b)/R;
          if(need>=1.)return 0.;
          if(need<=0.)return 1.;
          reach=wf((1.-need)/.09);
          float dry=1.-(1.-waveParams.z)*pow(need,1./1.7);
          age=(p>=dry?p-dry:p+1.-dry)*(waveGeom.w/waveParams.x);
          b=wb(cross,age);
        }
        if(age>waveLocal.z)return 0.;
        float f=min(1.,age/waveParams.w);
        return reach*(1.-f*f*(3.-2.*f));
      }
      vec4 waveOptics(out float froth){
        float u=wavePack0.x,cross=wavePack0.y,v=wavePack0.z,sc=wavePack0.w,shine=wavePack1.x,t=waveTime,p=wavePhase,amount=waveAmount;
        float bend=wb(cross,0.),delta=u-waveGeom.y+waveLocal.x+bend;
        float d=delta-waveGeom.w*floor(delta/waveGeom.w+.5);
        float crest=u-d,beach=crest-waveGeom.z;
        float steep=we((9.-beach)/6.),breaks=steep*we((6.-beach)/3.),collapse=we((3.7-beach)/3.8);
        float width=d<0.?1.93-.86*steep+.46*collapse:2.76;
        float q=abs(d)/width,peak=q>=1.?0.:.5+.5*cos(3.141592653589793*wf(q));
        float envelope=we((waveGeom.y-crest)/2.65)*we((beach+1.4)/2.5);
        float wash=min(1.,(waveGeom.x-waveEdge)/1.2)*wf((waveGeom.x+1.6-u)/1.6);
        float soak=1.-.58*amount,wet=u-waveEdge+sc*soak+bend*wash;
        float toe=wf((wet+.69)*2.15),depth=wf(wet/6.4);
        float returning=wf((p-.32)/.41),churnTime=max(wf(1.-p*2.4),wf((p-.83)/.17));
        float churn=wf((u-waveGeom.x+1.)/1.1)*wf((waveGeom.x+4.-u)/3.)*churnTime;
        float meniscus=max(0.,1.-abs(wet-.22)*2.35);
        float fleck=(wash!=0.||churn!=0.||meniscus!=0.)?.5+.5*sin(2.4*v+waveTrig.z+u):0.;
        float rag=(breaks!=0.||wash!=0.)?.16*sin(1.46*v+waveTrig.z)+.08*sin(3.83*v+waveTrig.w):0.;
        float band=wf(1.-abs(d+.22+rag-.43*collapse)/(.86+collapse*1.46));
        float roller=envelope*(.53*pow(peak,4.)+breaks*(1.14*band+.32*peak));
        float swash=wash*(1.32-.57*returning+.27*fleck)*wf(1.-abs(wet-.39+rag*1.6)/(1.21-.48*returning));
        froth=amount*max(roller,max(swash,churn*(1.02+.23*fleck)));
        vec3 col=mix(waveTint,waveFoamColor,wf(froth*.28));
        if(wet<6.4)col=mix(col,waveAqua,.65*(1.-depth));
        col=mix(col,waveStone,1.-wf((wet+.20)*2.9));
        col=mix(col,waveFoamColor,meniscus*(.32+.27*fleck))*shine;
        float alpha=toe*(.48+.52*depth);
        if(waveStain>.5&&wet<0.&&u<waveGeom.x+.5){
          float stain=.6*(wet>=-.3?1.:ws(u,cross,sc,t,p,amount,soak,bend));
          if(stain>alpha){col=mix(col,waveSand,1.-alpha/stain);alpha=stain;}
        }
        return vec4(col,alpha);
      }
    `;

      const fullWaveShader=`
        attribute vec2 waveGrid;
        uniform sampler2D waveHeightPack,waveGeometryPack; uniform vec2 waveGridSize;
        uniform float waveFull,waveBase,waveBack;
        vec4 waveData(sampler2D tex,vec2 xy){return texture2D(tex,(xy+vec2(.5))/waveGridSize);}
        float waveHeight(vec4 pk, float floorY){
          float u=pk.x,v=pk.y,margin=pk.z,sc=pk.w,t=waveTime,amount=waveAmount;
          float bend=wb(v,0.),delta=u-waveGeom.y+waveLocal.x+bend;
          float d=delta-waveGeom.w*floor(delta/waveGeom.w+.5),crest=u-d,beach=crest-waveGeom.z;
          float steep=we((9.-beach)/6.),breaks=steep*we((6.-beach)/3.);
          float collapse=we((3.7-beach)/3.8),width=d<0.?1.93-.86*steep+.46*collapse:2.76;
          float q=abs(d)/width,peak=q>=1.?0.:.5+.5*cos(3.141592653589793*wf(q));
          float lipTerm=(d+.39)/.74;float lip=max(0.,1.-lipTerm*lipTerm); 
          float envelope=we((waveGeom.y-crest)/2.65)*we((beach+1.4)/2.5);
          float amp=.12+.88*pow(1.-wf((waveGeom.y-crest)/(waveGeom.y-waveGeom.z)),1.4);
          float lift=(.82+1.66*amp)*(1.-.64*collapse)*envelope*(peak+.32*lip*lip*breaks*(1.-collapse))*(1.+.044*sin(.68*v+waveLocal.y));
          lift-=max(0.,lift-1.43)*(1.-we(margin/2.3));
          float wash=min(1.,(waveGeom.x-waveEdge)/1.2)*wf((waveGeom.x+1.6-u)/1.6);
          float wet=u-waveEdge+sc*(1.-.58*amount)+bend*wash;
          float film=wash*wf(wet+.2)*(.053+.11*(1.-waveBack)*max(0.,1.-abs(wet-.6)/1.5));
          return max(waveBase+lift*amount,floorY+.015+film);
        }
        vec3 wavePosition(vec2 grid){
          vec4 geom=waveData(waveGeometryPack,grid),pk=waveData(waveHeightPack,grid);
          return vec3(geom.x,waveHeight(pk,geom.z),geom.y);
        }
        bool waveInside(vec2 q){return all(greaterThanEqual(q,vec2(0.)))&&all(lessThan(q,waveGridSize));}
        vec3 waveFullNormal(vec2 q){
          vec2 dirs[6];dirs[0]=vec2(-1.,-1.);dirs[1]=vec2(0.,-1.);dirs[2]=vec2(1.,0.);
          dirs[3]=vec2(1.,1.);dirs[4]=vec2(0.,1.);dirs[5]=vec2(-1.,0.);
          vec3 center=wavePosition(q),v[6];bool valid[6];
          for(int i=0;i<6;i++){vec2 a=q+dirs[i];valid[i]=waveInside(a);v[i]=valid[i]?wavePosition(a)-center:vec3(0.);}
          vec3 n=vec3(0.);
          for(int i=0;i<6;i++){int j=(i+1)%6;if(valid[i]&&valid[j])n+=cross(v[i],v[j]);}
          return normalize(n);
        }
      `;
      if(!skin.getAttribute('wavePack0')){
      const gpuPack0=new Float32Array(NV*4),gpuPack1=new Float32Array(NV*2),gpuTint=new Float32Array(NV*3);
      for(let r=0;r<rows.length;r++)for(let j=0;j<=cols;j++){
        const k=rows[r].base+j;gpuPack0.set([rows[r].u,crossAt[k],vAt[k],scallopAt[k]],k*4);
        gpuPack1[2*k]=sheenAt[k];gpuPack1[2*k+1]=marginAt[k];gpuTint.set(tint[r],k*3);
      }
      skin.setAttribute('wavePack0',new T.BufferAttribute(gpuPack0,4));
      skin.setAttribute('wavePack1',new T.BufferAttribute(gpuPack1,2));
      skin.setAttribute('waveTint',new T.BufferAttribute(gpuTint,3));}
      if(full){
        const fullPk=new Float32Array(NV*4),fullGeom=new Float32Array(NV*4),fullGrid=new Float32Array(NV*2);
        for(let r=0;r<rows.length;r++)for(let j=0;j<=cols;j++){
          const k=rows[r].base+j;fullPk.set([rows[r].u,crossAt[k],marginAt[k],scallopAt[k]],4*k);
          fullGeom.set([PX[3*k],PX[3*k+2],rows[r].floorY,0],4*k);fullGrid.set([j,r],2*k);
        }
        skin.setAttribute('waveGrid',new T.BufferAttribute(fullGrid,2));
        const texture=data=>{const t=new T.DataTexture(data,cols+1,rows.length,T.RGBAFormat,T.FloatType);t.minFilter=t.magFilter=T.NearestFilter;t.generateMipmaps=false;t.needsUpdate=true;return t};
        Object.assign(gpuWave,{full:{value:1},base:{value:surface0},back:{value:0},grid:{value:new T.Vector2(cols+1,rows.length)},heightPack:{value:texture(fullPk)},geometryPack:{value:texture(fullGeom)}});
        fullMask=new Uint8Array(NV);
      }
      const material=waterMat.clone();
      material.name=full?'Wave Pool full GPU surface pilot':'Wave Pool GPU optics pilot';
      material.customProgramCacheKey=()=>full?'wave-full-pilot-localphase-v2':'wave-optics-pilot-localphase-v2';
      material.onBeforeCompile=shader=>{
        // Reuse the identical turbulence/fragment path, change only the
        // optical varying and vertex colour calculation.
        waterMat.onBeforeCompile(shader);
        shader.uniforms.waveGPU=gpuWave.flag;shader.uniforms.waveTime=gpuWave.time;shader.uniforms.waveAmount=gpuWave.amount;
        shader.uniforms.waveEdge=gpuWave.edge;shader.uniforms.wavePhase=gpuWave.phase;shader.uniforms.waveSince=gpuWave.since;shader.uniforms.waveStain=gpuWave.stain;
        shader.uniforms.waveGeom=gpuWave.geometry;shader.uniforms.waveParams=gpuWave.params;shader.uniforms.waveTrig=gpuWave.trig;shader.uniforms.waveLocal=gpuWave.local;shader.uniforms.waveFoamColor=gpuWave.foam;
        shader.uniforms.waveAqua=gpuWave.aqua;shader.uniforms.waveStone=gpuWave.wetStone;shader.uniforms.waveSand=gpuWave.wetSand;
        if(full){
        shader.uniforms.waveFull=gpuWave.full;shader.uniforms.waveBase=gpuWave.base;shader.uniforms.waveBack=gpuWave.back;
        shader.uniforms.waveGridSize=gpuWave.grid;shader.uniforms.waveHeightPack=gpuWave.heightPack;shader.uniforms.waveGeometryPack=gpuWave.geometryPack;
        shader.vertexShader=gpuOpticsShader+fullWaveShader+shader.vertexShader.replace(
          '#include <beginnormal_vertex>','#include <beginnormal_vertex>\n if(waveFull>.5)objectNormal=waveFullNormal(waveGrid);').replace(
          'breaker=vec3(position.xz,aeration);',
          'breaker=vec3(position.xz,aeration); if(waveFull>.5)transformed.y=wavePosition(waveGrid).y; float f; vColor=waveOptics(f); breaker.z=f;');
        }else{
        shader.vertexShader=gpuOpticsShader+shader.vertexShader.replace(
          'breaker=vec3(position.xz,aeration);',
          'breaker=vec3(position.xz,aeration); float f; vColor=waveOptics(f); breaker.z=f;');
        }
      };
      if(full){fullOpticsMaterial=material;fullOpticsUniforms=gpuWave}else{opticsMaterial=material;opticsUniforms=gpuWave}
    }
    yield;const IX=skin.index.array;
    // Certify the unchanged regular index order once. If a future pool
    // has custom triangles, retain the generic exact normal calculation.
    yield;let regularWaveGrid=IX.length===(rows.length-1)*cols*6&&rows.every((r,i)=>r.base===i*(cols+1));
    yield;for(let r=1,i=0;regularWaveGrid&&r<rows.length;r++)for(let j=1;j<=cols;j++,i+=6){
      const k=rows[r].base+j,a=k-cols-2;
      if(IX[i]!==a||IX[i+1]!==a+1||IX[i+2]!==k||IX[i+3]!==a||IX[i+4]!==k||IX[i+5]!==k-1){regularWaveGrid=false;break}
    }

    // Horizontal triangle edges and the accumulated normal Y component
    // never change when the water surface only displaces on Y.
    yield;const edge4=new Float64Array(IX.length/3*4),normalY=new Float32Array(NV);
    // These arrays are private until construction completes. Retain every
    // ordered numeric operation; yield once per 256 triangles instead of
    // hopping through the generator for each individual stored component.
    yield;for(let i=0,n=0;i<IX.length;i+=3,n+=4){
      if(i%768===0)yield;
      const ia=IX[i],ib=IX[i+1],ic=IX[i+2],a=ia*3,b=ib*3,c=ic*3;
      const cbx=PX[c]-PX[b],cbz=PX[c+2]-PX[b+2],abx=PX[a]-PX[b],abz=PX[a+2]-PX[b+2];
      edge4[n]=cbx;edge4[n+1]=cbz;edge4[n+2]=abx;edge4[n+3]=abz;
      const ny=cbz*abx-cbx*abz;
      normalY[ia]+=ny;normalY[ib]+=ny;normalY[ic]+=ny;
    }
    // v0.432 lasting wet shore. Each exposed beach vertex finds, from the deterministic wash cycle, when the swash last
    // left it (W.runFrac falls as ((1-p)/(1-upShare))^1.7, with the crest bend of that moment) and keeps a darker
    // wet-sand stain that fades over SHORE_FADE seconds and is renewed by the next wash. Only footprints the water
    // actually reached (wet >= SHORE_REACH) stain, so dry paving beyond the run-up never does. Washes from before
    // the waves came on this session never count (no phantom moisture on first activation); a save restored with the
    // waves already running starts with its established wet band. Colour and alpha only: heights, the water edge,
    // push, wading and rings are untouched, and no attribute or texture is added.
    yield;const SHORE_REACH=-.3,SHORE_FADE=5.2,period=W.spacing/W.speed,wetSand=new T.Color(0x52321a);
    yield;let wetSince=null,firstWave=true;
    yield;W.shoreStain=(u,cross,sc,t,amount)=>shoreStain(u,cross,sc,t,W.phase(t),amount,1-.58*amount);  // for tests
    yield;W.shoreSince=()=>wetSince;
    function shoreStain(u,cross,sc,t,p,amount,soak,initialBend){
      const R=W.runUp*amount;if(R<=0)return 0;
      let b=initialBend??W.bend(cross,t),age=0,reach=1;
      for(let pass=0;pass<2;pass++){
        const need=(SHORE_REACH+o.waterU-u-sc*soak-b)/R;
        if(need>=1)return 0;
        if(need<=0)return 1;
        reach=fade((1-need)/.09);  // soft dry line instead of a one-row step
        const dry=1-(1-W.upShare)*need**(1/1.7);
        age=(p>=dry?p-dry:p+1-dry)*period;
        b=W.bend(cross,t-age);
      }
      if(t-age<wetSince)return 0;
      const x=Math.min(1,age/SHORE_FADE);
      return reach*(1-x*x*(3-2*x));
    }
    function normals(){
      const N=skin.getAttribute('normal');
      if(!N){skin.computeVertexNormals();return}
      const A=N.array;A.fill(0);
      // These indices were emitted as two consecutive triangles for
      // every pair of regular grid rows. Keep the exact accumulation order.
      if(regularWaveGrid){
        let n=0;
        for(let r=1;r<rows.length;r++){
          const base=rows[r].base;
          for(let j=1;j<=cols;j++,n+=8){
            const c=(base+j)*3,a=c-(cols+2)*3,b=a+3,d=c-3;
            const ay=PX[a+1],by=PX[b+1],cy=PX[c+1],dy=PX[d+1];
            if(ay===by&&by===cy&&cy===dy)continue;
            const cby=cy-by,aby=ay-by,nx=cby*edge4[n+3]-edge4[n+1]*aby,nz=edge4[n]*aby-cby*edge4[n+2];
            A[a]+=nx;A[a+2]+=nz;A[b]+=nx;A[b+2]+=nz;A[c]+=nx;A[c+2]+=nz;
            const dcy=dy-cy,acy=ay-cy,nx2=dcy*edge4[n+7]-edge4[n+5]*acy,nz2=edge4[n+4]*acy-dcy*edge4[n+6];
            A[a]+=nx2;A[a+2]+=nz2;A[c]+=nx2;A[c+2]+=nz2;A[d]+=nx2;A[d+2]+=nz2;
          }
        }
      }else{
      for(let i=0,n=0;i<IX.length;i+=3,n+=4){
        const a=IX[i]*3,b=IX[i+1]*3,c=IX[i+2]*3,by=PX[b+1],cby=PX[c+1]-by,aby=PX[a+1]-by;
        const nx=cby*edge4[n+3]-edge4[n+1]*aby,nz=edge4[n]*aby-cby*edge4[n+2];
        A[a]+=nx;A[a+2]+=nz;A[b]+=nx;A[b+2]+=nz;A[c]+=nx;A[c+2]+=nz;
      }
      }
      for(let i=0,j=0;i<A.length;i+=3,j++){
        const x=A[i],y=normalY[j],z=A[i+2],s=1/(Math.sqrt(x*x+y*y+z*z)||1);
        A[i]=x*s;A[i+1]=y*s;A[i+2]=z*s;
      }
      // A changed regular-grid height can affect only the normals of its
      // triangle neighbours (at most one row plus one vertex). The first
      // custom normal computation and an unverified topology still upload all.
      if(regularWaveGrid&&normalRangeReady&&patchMask){
        if(patchHi>patchLo)waveRange(N,Math.max(0,patchLo-cols-2),Math.min(NV,patchHi+cols+2));
      }else waveRange(N,0,NV);
      normalRangeReady=true;
    }
    function surfaceTick(t,amount,camera=null){
      const on=amount>0;
      let full=on&&globalThis.__waveGPU===true&&globalThis.__waveFullGPU===true&&!globalThis.__waveFullGPUFailed&&!globalThis.__waveGPUFailed&&regularWaveGrid;
      let heightOnly=on&&globalThis.__waveGPU===true&&!globalThis.__waveGPUFailed;
      if(full&&!fullOpticsMaterial)try{startGpuOptics(true)}catch(error){globalThis.__waveFullGPUFailed=true;globalThis.__waveGPUFailed=true;globalThis.__waveFullGPU=false;globalThis.__waveGPU=false;console.warn('Full GPU wave surface unavailable; using CPU',error);full=heightOnly=false}
      if(heightOnly&&!full&&!opticsMaterial)try{startGpuOptics()}catch(error){globalThis.__waveGPUFailed=true;console.warn('GPU wave optics unavailable; using CPU',error);heightOnly=false}
      surface.material=full?fullOpticsMaterial:heightOnly?opticsMaterial:waterMat;
      if(!full)skin.setDrawRange(0,Infinity);
      // Only the shader clock changes while calm. Leave the level mesh cached.
      quietTime.value=on?-1:t;
      if(!on&&wasActive===false){patchMask=null;return}
      wasActive=on;clock.value=t*W.speed;
      const prof=globalThis.__waveProf,t0=prof?performance.now():0;
      const edge=on?o.waterU+(W.edge(t)-o.waterU)*amount:o.waterU;
      const p=W.phase(t),back=fade((p-W.upShare)/.56);
      const stainOn=globalThis.__wetShore!==false;  // test switch only
      if(heightOnly){
        const g=full?fullOpticsUniforms:opticsUniforms;g.time.value=t;g.amount.value=amount;g.edge.value=edge;g.phase.value=p;
        g.since.value=Number.isFinite(wetSince)?wetSince:wetSince===-Infinity?-1e20:0;g.stain.value=stainOn?1:0;const TAU=Math.PI*2;g.trig.value.set((.83*t)%TAU,(-.62*t)%TAU,(3*t)%TAU,(-4*t)%TAU);g.local.value.set((W.speed*t)%W.spacing,t%TAU,t-g.since.value);if(full)g.back.value=back;
      }
      const returning=fade((p-.32)/.41),churnTime=Math.max(fade(1-p*2.4),fade((p-.83)/.17)),soak=1-.58*amount;
      patchMask=camera&&on&&amount<=1&&!heightOnly&&Number.isFinite(t)&&Math.abs(t)<1e7?wavePatchMask(camera):null;
      patchT=t;patchAmount=amount;patchEdge=edge;patchBack=back;patchSoak=soak;
      if(full){patchMask=fullMask;return}
      const mask=patchMask;
      if(globalThis.__waveTerrainPilot!==false&&mask&&patchHi<=patchLo){
        if(prof){prof.terrainSkipped=(prof.terrainSkipped||0)+1;prof.surfaceFrames=(prof.surfaceFrames||0)+1}
        return;
      }
      if(prof)prof.patchVertices=(prof.patchVertices||0)+(mask?mask.reduce((a,b)=>a+b,0):NV);
      for(let r=0;r<rows.length;r++){
        const {u,base,floorY}=rows[r],[tr,tg,tb]=tint[r];
        // All possible crest bends are within +/- 0.53. On an offshore
        // row beyond steepening and every shoreline term, when the entire
        // bend interval lies between crests the sample is exactly flat.
        if(on&&amount<=1&&Math.abs(t)<1e7&&u>=W.end+W.spacing/2+9.1&&u>=o.waterU+7.7){
          const centre=u-W.start+W.speed*t,lo=centre-.531,hi=centre+.531;
          const first=Math.round(lo/W.spacing),last=Math.round(hi/W.spacing);
          const near=lo-W.spacing*first,far=hi-W.spacing*last;
          if(first===last?(near>2.761||far< -1.931):last===first+1&&near>2.761&&far< -1.931){
            const y=Math.max(surface0,floorY+.015);
            for(let j=0;j<=cols;j++){
              const k=base+j;if(mask&&!mask[k])continue;const q=k*4,shine=sheenAt[k];
              PX[3*k+1]=PH[k]=y;if(heightOnly)continue;PD[k]=0;PC[q]=tr*shine;PC[q+1]=tg*shine;PC[q+2]=tb*shine;PC[q+3]=1;
            }
            continue;
          }
          // For the rest of these offshore rows, the ordinary wave
          // height sampler is unchanged. Every shoreline contribution is
          // already saturated or zero; evaluate only the actual crest foam.
          {
            const bed=floorY+.015;
            for(let j=0;j<=cols;j++){
              const k=base+j;if(mask&&!mask[k])continue;const swell=W.sample(u,crossAt[k],t,amount,marginAt[k],sample,true);
              PX[3*k+1]=PH[k]=Math.max(surface0+swell,bed);
              if(heightOnly)continue;
              const froth=amount*(sample.envelope*(.53*sample.peak**4));PD[k]=froth;
              c.r=tr;c.g=tg;c.b=tb;const foamMix=fade(froth*.28);if(foamMix)c.lerp(foam,foamMix);
              c.multiplyScalar(sheenAt[k]);const q=k*4;
              PC[q]=c.r;PC[q+1]=c.g;PC[q+2]=c.b;PC[q+3]=1;
            }
            continue;
          }
        }
        const wash=Math.min(1,(o.waterU-edge)/1.2)*fade((o.waterU+1.6-u)/1.6);
        const churn=fade((u-o.waterU+1)/1.1)*fade((o.waterU+4-u)/3)*churnTime;
        for(let j=0;j<=cols;j++){
          const k=base+j;if(mask&&!mask[k])continue;const v=vAt[k];
          const swell=on?W.sample(u,crossAt[k],t,amount,marginAt[k],sample):0;
          const wet=u-edge+scallopAt[k]*soak+(on?sample.bend*wash:0);
          const toe=on?fade((wet+.69)*2.15):1,depth=fade(wet/6.4);
          const film=wash*fade(wet+.2)*(.053+.11*(1-back)*Math.max(0,1-Math.abs(wet-.6)/1.5));
          PX[3*k+1]=PH[k]=Math.max(surface0+swell,floorY+.015+film);
          if(heightOnly)continue;
          // The shore lighting terms are multiplied by zero throughout
          // the open deep basin. Skip only those provably irrelevant trigs.
          const meniscus=Math.max(0,1-Math.abs(wet-.22)*2.35);
          const fleck=on&&(wash!==0||churn!==0||meniscus!==0)?.5+.5*Math.sin(2.4*v+t*3+u):0;
          let froth=0;
          if(on){
            const {d,breaks,collapse,envelope,peak}=sample;
            const rag=on&&(breaks!==0||wash!==0)?.16*Math.sin(1.46*v+t*3)+.08*Math.sin(3.83*v-4*t):0;
            const band=fade(1-Math.abs(d+.22+rag-.43*collapse)/(.86+collapse*1.46));
            const roller=envelope*(.53*peak**4+breaks*(1.14*band+.32*peak));
            const swash=wash*(1.32-.57*returning+.27*fleck)*fade(1-Math.abs(wet-.39+rag*1.6)/(1.21-.48*returning));
            froth=amount*Math.max(roller,swash,churn*(1.02+.23*fleck));
          }
          PD[k]=froth;
          c.r=tr;c.g=tg;c.b=tb;const foamMix=fade(froth*.28);if(foamMix)c.lerp(foam,foamMix);
          if(!on){
            // Only light varies on the dormant pool. Keep its surface perfectly level.
            const depth=Math.min(1,Math.max(0,(u-o.waterU)/(o.head-o.waterU)));
            const glint=Math.sin(u*3.1+1.8*Math.cos(v*.94))*Math.cos(v*1.5+u*.94);
            c.copy(quietShore).lerp(quietDeep,Math.sqrt(depth)).multiplyScalar(.96+.11*glint+.28*Math.max(0,glint)**5);
          }
          if(wet<6.4)c.lerp(aqua,.65*(1-depth));
          if(on){
            const stoneMix=1-fade((wet+.20)*2.9);if(stoneMix)c.lerp(wetStone,stoneMix);
            if(meniscus)c.lerp(foam,meniscus*(.32+.27*fleck));
          }
          c.multiplyScalar(sheenAt[k]);
          let alpha=toe*(.48+.52*depth);
          if(stainOn&&on&&wet<0&&u<o.waterU+.5){
            const stain=.6*(wet>=SHORE_REACH?1:shoreStain(u,crossAt[k],scallopAt[k],t,p,amount,soak,sample.bend));
            if(stain>alpha){c.lerp(wetSand,1-alpha/stain);alpha=stain}
          }
          const q=4*k;PC[q]=c.r;PC[q+1]=c.g;PC[q+2]=c.b;PC[q+3]=alpha;
        }
      }
      const lo=mask?patchLo:0,hi=mask?patchHi:NV;
      waveRange(heights,lo,hi);if(!heightOnly){waveRange(density,lo,hi);waveRange(rgb,lo,hi)}
      const t1=prof?performance.now():0;normals();
      if(prof){const t2=performance.now();prof.verts=(prof.verts||0)+t1-t0;prof.normals=(prof.normals||0)+t2-t1;prof.surfaceFrames=(prof.surfaceFrames||0)+1}
    }
    yield;W.opticsPilot={cpu:()=>{globalThis.__waveGPU=false;globalThis.__waveFullGPU=false;skin.setDrawRange(0,Infinity);surface.material=waterMat;},
      recover:()=>{globalThis.__waveGPU=false;globalThis.__waveFullGPU=false;skin.setDrawRange(0,Infinity);surfaceTick(patchT,patchAmount,null);},
      drawRange:fullWaveRange,
      fullActive:()=>surface.material===fullOpticsMaterial&&!!fullOpticsMaterial,
      active:()=>surface.material===opticsMaterial&&!!opticsMaterial,
      test:surfaceTick};
    yield;const rings=guestRings(live,W.rings.slice(0,spareHulls?4:W.rings.length).map(r=>r.color));
    yield;rings.name='Wave guest tubes';
    yield;const guestsByRing=[];
    yield;for(const a of d.crowd.agents)if(a.wavePool&&a.ringIndex!==undefined)guestsByRing[a.ringIndex]=a;
    // Culled as a whole against a sphere round the basin; exposed on the wave model for cost checks.
    yield;const bounds=new T.Sphere(new T.Vector3(o.cx,8,o.cz),Math.hypot(o.w,o.d)/2+1);
    yield;surface.castShadow=false;
    yield;surface.boundingSphere=rings.boundingSphere=bounds;
    yield;live.add(benchTag(surface,'wave'));
    yield;W.meshes=[surface,rings];
    yield;const M=new T.Matrix4(),V=new T.Vector3(),S=new T.Vector3(),Q=new T.Quaternion(),E=new T.Euler();
    yield;const heading=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),o.angle);
    yield;const seatHeading=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),Math.PI/2);
    // One small batch of spray, confined to the overturning edge. Each
    // tuft starts on the moving front, loses height and meets the bore.
    yield;const dots=document.createElement('canvas');yield;dots.width=dots.height=64;
    yield;const pen=dots.getContext('2d');
    yield;for(let i=0;i<88;i++){
      yield;const r=Math.sqrt(i/88);
      yield;pen.fillStyle='rgba(241,255,255,'+(.84-.58*r)+')';
      yield;pen.beginPath();yield;pen.arc(32+28*r*Math.cos(2.4*i),32+28*r*Math.sin(2.4*i),.95+4*(1-r),0,Math.PI*2);yield;pen.fill();
    }
    yield;const cosA=Math.cos(o.angle),sinA=Math.sin(o.angle);
    yield;const spume=new T.InstancedMesh(new T.PlaneGeometry(1,1),
      new T.MeshBasicMaterial({map:new T.CanvasTexture(dots),transparent:true,opacity:.86,depthWrite:false,side:T.DoubleSide,forceSinglePass:true}),192);
    yield;spume.frustumCulled=false;yield;spume.renderOrder=2;yield;live.add(benchTag(spume,'wave'));
    function spill(t,amount){
      const phase=W.phase(t),strength=amount*fade((phase-.27)*5)*fade((1-phase)*6);
      spume.visible=strength>0;
      if(!spume.visible)return;
      const centre=W.end+(1-phase)*W.spacing;
      const l=o.edge(centre,1)+.85,r=o.edge(centre,2)-.85;
      let count=0;
      for(let i=0;i<192;i++){
        const v=l+(r-l)*((i*.618034)%1),age=(t*2.42+i*.423)%1;
        const burst=fade(.56+.47*Math.sin(v*1.42+t*3)+.33*Math.sin(.82*v-t*5));
        const size=strength*burst*4*age*(1-age);
        if(size<.04)continue;
        const u=centre-W.bend(v,t)-.05-.8*age+.12*Math.sin(27*i);
        const x=60+(u-60)*cosA+v*sinA,z=-7.5-(u-60)*sinA+v*cosA;
        if(!o.contains(x,z))continue;
        const y=foamHeight(x,z)+size*(.055+.22*Math.sin(17*i)**2);
        M.makeRotationY(o.angle-Math.PI/2);M.scale(S.set(.68*size,.49*size,1));
        M.setPosition(x,y,z);spume.setMatrixAt(count++,M);
      }
      spume.count=count;if(count)uploadPackedPrefix(spume.instanceMatrix,count);
    }
    // show: v0.431 offscreen gate from the dispatch ({surface,fall} false only when the camera cone clearly misses that
    // part). A skipped surface keeps its last mesh; the first frame it may be seen rebuilds it from the current time
    // before anything (spume, waterfall spray, wakes) reads its heights. Spume is hidden while its surface is skipped.
    yield;waveView=(t,cut,show)=>{
      // Opt-in timer buckets (?perf bench sets globalThis.__waveProf); inert otherwise.
      const prof=globalThis.__waveProf,P=prof?()=>performance.now():null;let q=P?.();
      const seeSurface=show?.surface!==false,seeFall=show?.fall!==false;
      // Wet-shore history clock: tracked every frame, even while the surface itself is skipped offscreen.
      if((cut?.swell??Number(W.on()))>0){if(wetSince===null||t<wetSince)wetSince=firstWave?-Infinity:t}else wetSince=null;
      firstWave=false;
      if(seeSurface)surfaceTick(t,cut?.swell??Number(W.on()),show?.final?show.camera:null);
      if(prof){const n=P();prof.surface=(prof.surface||0)+n-q;q=n}
      if(seeSurface)spill(t,cut?.swell??Number(W.on()));else spume.visible=false;
      if(prof){const n=P();prof.spill=(prof.spill||0)+n-q;q=n;if(!seeSurface)prof.skipSurface=(prof.skipSurface||0)+1;if(!seeFall)prof.skipFall=(prof.skipFall||0)+1}
      rings.visible=W.on();
      if(rings.visible)for(let i=0;i<rings.count;i++){
        const a=W.ringAt(i,t),size=waveSizes[i];
        // Reserved seats travel with their riders. During the walk-in,
        // do not show seemingly available tubes out in the open water.
        // NPC follow-up: a freed guest ring is drawn once, by its spare hull, until its rider climbs back on.
        if(W.vacancies?.has(i)){rings.setMatrixAt(i,M.makeTranslation(0,-100,0));continue}
        const guest=guestsByRing[i]?.pose(t);
        if(guest&&(!guest.seated||Math.hypot(guest.x-a.x,guest.z-a.z)>.1)){
          rings.setMatrixAt(i,M.makeTranslation(a.x,-100,a.z));continue;
        }
        Q.setFromEuler(E.set(0,0,a.tilt)).premultiply(heading).multiply(seatHeading);
        M.compose(V.set(a.x,a.y,a.z),Q,S.set(size,1,size));
        rings.setMatrixAt(i,M);
      }
      rings.instanceMatrix.needsUpdate=true;
      if(prof){const n=P();prof.rings=(prof.rings||0)+n-q;q=n}
      if(seeFall)fallTick?.(t,cut?.spill??Number(W.on()),cut?.fallTail);
      if(prof){const n=P();prof.fall=(prof.fall||0)+n-q;prof.frames=(prof.frames||0)+1}
    };
    yield;const foamHeight=(x,z)=>W.contact(x,z,0,heightAttribute);yield;foamHeight.fixed=(x,z)=>{const read=W.fixedContact(x,z);return ()=>read(0,heightAttribute)};yield;W.opticsPilot.contact=foamHeight;
    yield;let fallTick=null;
    yield;{
      yield;const F=o.waterfall,fall=waveFall({fall:F,base:surface0,height:foamHeight,surface}),{curtain,spray}=fall;
      yield;live.add(curtain);
      yield;F.wall.forEach(([x0,z0],i)=>{
        if(i===F.wall.length-1)return;
        const [x1,z1]=F.wall[i+1],L=Math.hypot(x1-x0,z1-z0);
        box(g,0x2d7f8f,(x0+x1)/2-.15,F.top+.2,(z0+z1)/2,1.2,.4,L+.5).rotation.y=Math.atan2(x1-x0,z1-z0);
      });
      yield;live.add(spray);yield;fallTick=fall.tick;
      yield;waterfallView={tick:fallTick};yield;W.fallMeshes=[curtain,spray];
      yield;W.viewBounds={surface:[surface,bounds],fall:[[curtain,curtain.geometry.boundingSphere],[spray,spray.geometry.boundingSphere]]};
    }
    // v0.84 poolside safety rails: posts every ~2 and two rails following each run's polyline (same amber as the bridge).
    yield;for(const [bank,{pts}] of o.rails.entries()){
      yield;const g=railFallback;
      // The original north line continues inside the sandstone. End visible metal at
      // the last clear/load-bearing post; leave the registered barrier and both exits alone.
      yield;const north=bank===0,stop=north?pts.findIndex(([x])=>x>=38):pts.length;
      yield;const end=stop>=2?stop:pts.length,tail=end-1;
      yield;for(let i=0;i<end;i++){
        yield;const [x,z]=pts[i];
        yield;if(north&&i===tail){
          yield;box(g,amber,x,P+.76,z,.18,1.52,.18,.018);
          yield;box(g,0xe69b29,x,P+.026,z,.23,.052,.23,.013);
          yield;box(g,0xf0ac31,x,P+1.515,z,.194,.045,.194,.014);
        }else if(i%2===0||i===tail)box(g,amber,x,P+.75,z,.14,1.5,.14);
      }
      yield;for(let i=0;i<tail;i++){yield;const [x0,z0]=pts[i],[x1,z1]=pts[i+1],L=Math.hypot(x1-x0,z1-z0);
        yield;for(const y of [P+.6,P+1.4])box(g,amber,(x0+x1)/2,y,(z0+z1)/2,.1,.1,L).rotation.y=Math.atan2(x1-x0,z1-z0)}
    }
    // Separate from the bridge so its original six meshes and other
    // park assets stay shared. Replace all old guard runs in one frame.
    yield;const railBake=bake(railFallback);
    yield;parkAsset('WavePoolRails',rails=>{
      const parts=new Set(['TerraceAmber','TerraceBronze','BanksAmber','BanksBronze']);
      let complete=true;
      rails.traverse(o=>{
        if(!o.isMesh)return;
        if(!parts.delete(o.name)||!o.geometry.attributes.position?.count)complete=false;
        o.receiveShadow=true;o.castShadow=false;
      });
      if(!complete||parts.size)return;
      terraceSockets(rails);
      const amber=rails.getObjectByName('TerraceAmber');if(amber?.geometry.index?.count===12372)tightStaticFrustum(amber);
      waveGuards(rails);
      enableSunCaster(amber,4124);
      enableSunCaster(rails.getObjectByName('BanksAmber'),724);
      live.add(rails);
      retireBakedFallback(railFallback,railBake);
    },'0.576.0-dev');
    yield;waveView(0);
    yield;wakes=raftWakes(live,d,player,splashdown.height,foamHeight);
  }})();
  // Carry the planted rim around the new deep end.
  yield;d.recess.walls.forEach((b,i)=>{
    // The first angled jamb cuts across the rounded liner below the
    // stonework. End its visual backing under the lowest stone course.
    const bottom=i===1?6.58:2;
    // Seat the north bridge-foot backing behind the continuous layered face;
    // the original collision wall, cap, rails and pool liner remain as built.
    const behind=i===0?.42:0;
    // End the straight backing inside the turn, keeping its far end fixed.
    const shorten=i===0?.8:0;
    // Behind the carved courses of the spill face, trim the hidden backing's
    // front by .42. Its back, cap height and the collision wall do not move.
    const trim=i>=2&&i<=11?.42:0;
    rockPart(box(g,i%2?0xa17959:0x926c52,b.x-O+shorten/2+Math.cos(b.angle)*trim/2,(20+bottom)/2,b.z-behind-Math.sin(b.angle)*trim/2,
      1.1-trim,20-bottom,b.len+.35-shorten),ROCK.wet).rotation.y=b.angle;
  });
  // Keep slide-only pieces out of the baked terrain so the photo
  // switch leaves the ground, stations and paths in place.
  yield;const slideDetails=group(live);
  // Reserved pockets (placeholders only), robot NPC loop, elevator foot and bridge line.
  yield;const tint={stalls:0xf1ba76,elevator:0x1d2b4f};
  yield;for(const r of d.reserves){
    yield;if(r.kind==='stalls')continue; // filled by the kiosks above
    yield;ring(g,tint[r.kind],r.x,P+.06,r.z,r.r,.12).rotation.x=Math.PI/2;
  }
  yield;for(let i=0;i<d.bridge.length-1;i++){
    yield;const [a,b]=[d.bridge[i],d.bridge[i+1]],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/2);
    yield;for(let j=0;j<n;j+=2)box(g,0xc98a4b,a[0]+(b[0]-a[0])*j/n,P+.05,a[1]+(b[1]-a[1])*j/n,.6,.06,.6);
    yield;if(i)rod(g,0xc98a4b,a[0],P+.4,a[1],.8,.8);
  }
  yield;for(let i=0;i<72;i++){
    yield;const a=i/72*Math.PI*2,x=C.x+d.npcLoop.r*Math.cos(a),z=C.z+d.npcLoop.r*Math.sin(a);
    yield;if(z>C.seam+1&&!Object.values(d.pools).some(o=>o.poly?[[0,0],[.6,0],[-.6,0],[0,.6],[0,-.6]].some(([u,v])=>d.wave.contains(x+u+O,z+v)):o.r?Math.hypot(x-o.cx,z-o.cz)<o.r+.6:Math.abs(x-o.cx)<o.w/2+.6&&Math.abs(z-o.cz)<o.d/2+.6))box(g,0x7a8fb5,x,P+.04,z,.5,.05,.5);
  }
  // The opening and final starter hand-off share the entrance's moving slats.
  yield;const palmGatewayFallback=palmGateBeam(live,palmBeam.x,palmBeam.z,palmBeam.length,palmYaw);
  // Centre and square the new opening on the actual west trail (z -3..5). Its 8-unit
  // throat constrains the swung leaves, not the wider outline of the decorative rock.
  yield;const palmGateway=loadPalmGateway(live,d.palmEntryGate,palmGatewayFallback,palmPiers,model=>{
    dressPalmPots?.(model);
    if(!baked)return;
    const arch=model.getObjectByName('01_·_Fixed_sandstone_arch_surface');
    const bed='Continuous_shaded_arch_bed';
    enableSunCaster(arch?.getObjectByName(bed),332);
    enableSunCaster(arch?.getObjectByName(bed+'_1'),1448);
    enableSunCaster(arch?.getObjectByName(bed+'_2'),2260);
    // Solid plank faces and returns rotate with the two original pivots.
    for(const [pivot,leaf] of [['Hinge_Left','Bevelled_teal_cedar_board_1'],['Hinge_Right','Bevelled_teal_cedar_board_1001']]){
      const hinge=model.getObjectByName(pivot);
      enableSunCaster(hinge.getObjectByName(leaf),416,false);
      enableSunCaster(hinge.getObjectByName(leaf+'_1'),180,false);
    }
  });
  yield;const scrubView=scrubArt(live,d,warmGhost);
  yield;const palmGateCrew=palmGateActors(live,d.palmEntryGate);
  // v0.422 import-first: the GLB now carries its Blender Principled materials (Pigment vertex colour, double-sided).
  yield;const [wingBackup]=d.palmEntryGate.southReturn.map(({outline,top,base=8},i)=>{
    const path=new T.Shape(outline.map(([x,z])=>new T.Vector2(x,-z)));
    const shell=new T.ExtrudeGeometry(path,{depth:top-base,bevelEnabled:false});
    shell.rotateX(-Math.PI/2);
    const piece=part(i?splashBackup:live,shell,i?0xa77957:0xc68f64,0,base,0);
    piece.name=i?'Palm splashdown rock backup '+i:'Palm south wing backup';
    return piece;
  });
  yield;parkAsset('PalmSouthWing',model=>{
    const wing=model.getObjectByName('PalmSouthWing');
    if(!wing?.geometry?.attributes.color||!wing.geometry.attributes.normal)return;
    wing.castShadow=false;
    live.add(model);wingBackup.visible=false;wingBackup.removeFromParent();wingBackup.geometry.dispose();
  },'return-a');
  // v0.249 FW-ENTRY-GATEWAY: plain slate roll-up shutter in a compact header, small utility plate, two red dome
  // beacons (dark while shut; warning pulses continue until the works is back online). Same x 47 plane,
  // same z 20..30 opening and 8-unit height as the old bars; collision (works.shutter) is untouched.
  // v0.250 (view only): the frame now shows. Slate guide posts stand just inside the opening edges (the old jambs were
  // buried in the corridor walls), the beacons sit on brackets at the top corners of the frame, the header is set into a
  // sandstone lintel up to the terrace, the plate is a flat bolted sign on the south reveal (now faced in sandstone
  // courses), and the court behind is one lit concrete tunnel to its turn. Nothing here collides.
  // Keep the two real lights at the park origin when the club hides live.
  // Dropping them from traversal changes Three's program keys even at zero intensity.
  yield;const alarmSpill=group(scene,O,0,0);
  alarmSpill.visible=!!d.active;
  let spillNear=false;
  const fwShut=(()=>{
    const sx=d.shutters[0].x-O,sz=d.shutters[0].z,hw=5,top=16,hdrH=1.4,slatTop=top-hdrH,P0=8;
    const slate=0x56636f,slateLt=0x67747f,slateDk=0x3c4750,frame=0x4a5661,iron=0x2b333a;
    const fixed=group(g,0,0,0);                                 // baked at the end of the block
    const postW=.36,inner=hw-postW;                             // posts occupy the outer .36 of each side of the opening
    // Header: slate steel box, flush bolt line, sitting directly on the guide posts.
    box(fixed,frame,sx,top-hdrH/2,sz,1.3,hdrH,hw*2+.8);
    box(fixed,slate,sx-.66,top-hdrH/2,sz,.06,hdrH-.32,hw*2+.4);
    for(let i=-5;i<=5;i++)ball(fixed,slateDk,sx-.7,top-.3,sz+i*.95,.07,.07,.04);
    for(let i=-5;i<=5;i++)ball(fixed,slateDk,sx-.7,slatTop+.3,sz+i*.95,.07,.07,.04);
    // Guide posts and their tracks, visible on both sides of the curtain.
    for(const k of [-1,1]){
      const z=sz+k*(hw-postW/2);
      box(fixed,frame,sx,(P0+slatTop)/2,z,1.2,slatTop-P0,postW);
      box(fixed,slate,sx-.62,(P0+slatTop)/2,z+k*.02,.06,slatTop-P0-.2,postW-.1);   // front flange face
      box(fixed,iron,sx,(P0+slatTop)/2,sz+k*(inner-.03),.42,slatTop-P0,.06);        // dark track slot facing the curtain
      for(const y of [P0+1.2,(P0+slatTop)/2,slatTop-1.2])ball(fixed,slateDk,sx-.66,y,z,.07,.07,.04);
    }
    // Hazard sill: full-width bars, level with the entry floor behind them.
    for(let i=0;i<10;i++)box(fixed,i%2?iron:0xd9a81c,sx-.62,P0+.001,sz-hw+.5+i,.9,.05,1);
    // Roller motor on the north end of the header.
    box(fixed,frame,sx+.05,top+.38,sz-hw+1.1,1.1,.76,1.5);
    box(fixed,slateDk,sx-.5,top+.38,sz-hw+1.1,.06,.5,1.2);
    // Sandstone lintel courses from the header to the terrace soffit, so the frame reads as set into the wall.
    const sand=[0xbf8966,0xddaf82,0xb6815e,0xc49572];
    for(let k=0;k<2;k++)for(let j=0;j<4;j++)
      box(oldBay,sand[(j+k)%4],sx+.25,top+.95+k*1.9,sz-hw-.2+(j+.5)*(hw*2+.4)/4,.9,1.86,(hw*2+.4)/4-.06,.1);
    // South reveal (the corridor's south wall return, x 42.5..47): face it in the same sandstone courses instead of
    // the bare core colour, so both sides of the mouth read as one cut wall.
    {
      const zf=sz+hw-.07,xa=42.95,xb=sx-.62;
      for(let k=0;k<4;k++){
        const y0=P0+k*3.08,segs=k%2?3:2;
        for(let j=0;j<segs;j++){
          const a=xa+(xb-xa)*j/segs,b=xa+(xb-xa)*(j+1)/segs;
          box(oldBay,sand[(k*2+j)%4],(a+b)/2,y0+1.54,zf,b-a-.06,3.02,.16+.05*((k+j)%2),.1);
        }
      }
    }
    bake(oldBay);
    // Utility plate: a flat bolted sign on the south reveal, facing the plaza approach.
    const pc=document.createElement('canvas');pc.width=512;pc.height=256;
    const px=pc.getContext('2d');px.fillStyle='#2e353b';px.fillRect(0,0,512,256);
    px.strokeStyle='#6c7780';px.lineWidth=10;px.strokeRect(8,8,496,240);
    px.fillStyle='#e8e4d6';px.textAlign='center';px.textBaseline='middle';
    px.font='800 76px system-ui';px.fillText('FILTER WORKS',256,96,450);
    px.font='700 52px system-ui';px.fillText('STAFF ONLY',256,176,420);
    for(const [u,v] of [[30,30],[482,30],[30,226],[482,226]]){px.fillStyle='#8a949c';px.beginPath();px.arc(u,v,9,0,7);px.fill()}
    const pt=new T.CanvasTexture(pc);pt.colorSpace=T.SRGBColorSpace;
    {
      const plx=45.42,ply=11.2,plz=sz+hw-.3;   // clear of the bluff rocks that start at x 44.6
      box(g,iron,plx,ply,plz+.1,1.56,.8,.14);
      const plate=part(g,new T.PlaneGeometry(1.5,.75),new T.MeshBasicMaterial({map:pt}),plx,ply,plz);
      plate.rotation.y=Math.PI;plate.castShadow=false;
    }
    // The court behind the shutter, up to its turn south (x 54), is the first length of the lined return leg. One set of
    // bay lines (the turn's own 13/6 pitch, carried back to the frame) sets the floor joints, ceiling ribs and pipe
    // brackets here, and the fitted cassettes, lamps and ducts in works-entry-interior.js.
    const lining=group(g,0,0,0);
    {
      const xe=d.corridor.leg.x1-.05,legX=d.corridor.leg.x0,x0=sx+.62,wallH=slatTop-P0;
      const navy=0x1c354b,rib=0x344f66,plates=[0x64717b,0x657480];
      const pitch=13/6,line=k=>legX+k*pitch,floorY=P0+.026,zn=sz-hw,zs=sz+hw;
      // Solid backing sheets. They keep the wall's shadow; the fitted steel stands on them.
      box(lining,navy,(x0+xe)/2,P0+wallH/2,zn+.03,xe-x0,wallH,.06);
      box(lining,navy,(x0+legX)/2,P0+wallH/2,zs-.03,legX-x0,wallH,.06);
      box(lining,navy,xe+.02,P0+wallH/2,sz,.06,wallH,hw*2);
      // Floor plates at the return leg's height and joint width, on one dark bed.
      box(lining,navy,(line(-3)+xe)/2,P0,sz,xe-line(-3),.024,hw*2);
      for(let i=-3;i<5;i++)for(let j=0;j<4;j++){
        const a=line(i)+.014,b=Math.min(line(i+1)-.014,xe);
        box(lining,plates[(i+j+4)%2],(a+b)/2,floorY-.014,zn+(j+.5)*2.5,b-a,.028,2.472);
      }
      // One threshold plate under the curtain, from the hazard sill to the first floor joint.
      box(lining,rib,(sx-.17+line(-3))/2,P0+.001,sz,line(-3)-sx+.17,.05,hw*2);
      box(lining,0x31526a,(x0+xe)/2,slatTop+.06,sz,xe-x0,.12,hw*2);                      // ceiling
      for(let k=-2;k<5;k++)box(lining,rib,line(k),slatTop-.18,sz,.3,.36,hw*2-.02);       // ribs, post to post
      // Blue service pipe: through the wall beside the frame, along the south wall, up into the ceiling at the turn.
      const blue=0x2f79b8,blueDk=0x23567f,py=13.35,pz=sz+hw-.55,pa=x0+.35,pb=legX-.55;
      const pipe=rod(fixed,blue,(pa+pb)/2,py,pz,.26,pb-pa);pipe.rotation.z=Math.PI/2;
      const rise=rod(fixed,blue,pb,(py+slatTop)/2,pz,.26,slatTop-py);
      ball(fixed,blue,pb,py,pz,.26);
      for(const x of [pa,pb-.9])box(fixed,blueDk,x,py,pz,.18,.68,.68);                    // flanges
      for(const x of [line(-2),line(-1)])box(fixed,iron,x,py,pz+.3,.18,.7,.14);          // brackets, on the posts
      entryInterior.court(g,{x0,x1:xe,turn:legX,pitch});
    }
    indexStaticStone(bake(fixed));
    entryLining=bake(lining);entryLining.name='Filter Works entry lining';indexStaticStone(entryLining);matchEntry();
    // Moving parts: the slat curtain (scales up into the header) and the beacon domes. Slats overlap so the closed
    // curtain is opaque.
    const slats=group(live,sx,slatTop,sz);slats.name="Filter Works shutter curtain";
    for(let i=0;i<17;i++)box(slats,i%2?slate:slateLt,0,-(.19+i*.38),0,.3,.42,inner*2+.1);
    box(slats,iron,-.05,-6.55,0,.46,.22,inner*2+.1);
    const off=new T.MeshPhongMaterial({color:0x5a1813,shininess:90,specular:0x664444,emissive:0x000000});
    const hc=document.createElement('canvas');hc.width=hc.height=64;
    {const x=hc.getContext('2d'),gr=x.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,90,60,1)');gr.addColorStop(.35,'rgba(255,50,30,.45)');gr.addColorStop(1,'rgba(255,30,10,0)');x.fillStyle=gr;x.fillRect(0,0,64,64)}
    const haloMat=new T.SpriteMaterial({map:new T.CanvasTexture(hc),transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending});
    // Beacons on small shelf brackets at the top corners of the frame, just under the header, symmetric about the
    // opening and in front of the reveals, so both read from the plaza approach. One shared material: always in phase.
    const glows=[sz-hw+.42,sz+hw-.42].map((z)=>{
      const lx=sx-1.04,y=13.62;
      box(g,iron,sx-.98,y-.24,z,.76,.1,.7);                      // shelf
      box(g,iron,sx-.6,y-.5,z,.08,.6,.3);                        // gusset onto the post flange
      rod(g,iron,lx,y-.1,z,.32,.18);                             // base ring
      const dome=ball(live,off,lx,y+.12,z,.33,.42,.33);dome.material=off;
      const glow=new T.Sprite(haloMat);glow.position.set(lx-.15,y+.1,z);glow.name="Filter Works opening beacon";glow.scale.set(3.3,3.3,1);live.add(glow);glow.visible=false;
      const wash=new T.PointLight(0xff2915,0,8.5,2);
      wash.name="Filter Works alarm wall spill";wash.position.set(lx-.53,y+.16,z);wash.castShadow=false;alarmSpill.add(wash);
      return glow;
    });
    // Repeat the warning colour below each dome on the moving gate's
    // fixed guides, so the cue can survive the long sightline on a phone.
    const stripFinish=new T.MeshBasicMaterial({color:0x000000});
    const strips=[-1,1].map(k=>{
      const bar=box(live,stripFinish,sx-.69,P0+3.35,sz+k*(hw-.18),.06,2.86,.22);
      bar.name="Filter Works warning strip";bar.castShadow=false;bar.visible=false;return bar;
    });
    const smooth=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)};
    return (powered,flash,pending,online,time,eye)=>{
      const t=3.2-flash,live_=flash>0;
      // Never show a curtain in the way of an already-open physical
      // doorway, even if Joelbot reaches the track before the reveal ends.
      const clearance=powered&&player.x-O>sx-6.2&&Math.abs(player.z-sz)<7;
      const travel=live_?smooth((t-.29)/1.31):powered&&!pending?1:0;
      // Raise the steel at a constant slat size; once behind the opaque
      // lintel each piece can leave the visible mesh without clipping above it.
      const displacement=travel*6.72;
      slats.position.y=slatTop+displacement;slats.visible=!clearance&&travel<.995;
      for(const piece of slats.children)piece.visible=piece.position.y+displacement<.60;
      // Keep the original reveal first. Its envelope crossfades into a
      // softer matched pulse; no elapsed state is saved or shared with
      // the curtain. Reopened incomplete saves run the same warning.
      const pulse=age=>.5+.5*Math.cos((age-.26)*Math.PI*2/.91);
      const intro=live_?smooth(flash/.68):0;
      const k=powered&&!pending&&!online?
        pulse(t)*smooth(t/.115)*intro+.68*pulse(time)*(1-intro):0;
      off.emissive.setRGB(1.8*k,.25*k,.065*k);off.color.setHex(k>.05?0xff5637:0x5a1813);
      haloMat.opacity=k*.93;for(const s of glows)s.visible=k>.02;
      // Keep the shader light count stable across the whole park. Outside
      // the approach or once restored, zero the intensity (no illumination).
      const distance=Math.hypot(eye.x-(O+sx),eye.z-sz);
      spillNear=distance<(spillNear?65:54);
      const warn=powered&&!pending&&!online&&spillNear;
      for(const lamp of alarmSpill.children)lamp.intensity=warn?52*k:0;
      stripFinish.color.setRGB(1.6*k,.4*k,.065*k);
      for(const bar of strips)bar.visible=k>.075;
    };
  })();
  yield;const works=d.works,{dx,dz}=works.site,room=group(g,dx,0,dz);
  // Cables use world positions. Only the fixtures and moving assemblies use room coordinates.
  yield;const updateGallery=yield* pumpGalleryView(room,group(live,dx,0,dz),supply,d,player,scene,finishAsset,baked);
  yield;const bakedWorksRoomStaticMesh=bake(room);
  yield;if([74064,91560,106140].includes(bakedWorksRoomStaticMesh?.geometry.attributes.position.count)){tightStaticFrustum(bakedWorksRoomStaticMesh);indexStaticStone(bakedWorksRoomStaticMesh,140000);}
  // With the condensers instanced separately the room pack saves 1,978,692 bytes.
  // Partition only the settled room bake. Keep the whole draw's lazy bounds
  // and share the final packed attributes across the two sections.
  else if(bakedWorksRoomStaticMesh?.geometry.attributes.position.count===93372){
    const fixed=bakedWorksRoomStaticMesh;
    if(baked)fixed.userData.parkSunRoom=true;
    indexStaticStone(fixed,93372,1950000,{keepLazyBox:true})?.then(()=>{
      if(fixed.parent===room&&fixed.geometry.index?.count===93372&&fixed.geometry.attributes.position.count===33221&&
         fixed.material.isMeshPhongMaterial&&!fixed.material.displacementMap&&fixed.material.onBeforeCompile===T.Material.prototype.onBeforeCompile)
        void staticSpatialBatchSliced(fixed,76,'Works room cells');
    });
  }
  yield;worksDaylight(g,d);
  yield;{yield;const Rc=d.feed.recess,fx=Rc.x+.98,mz=-47.2;   // clear of the strata ledges
   yield;d.levels.forEach((y,i)=>{if(!i)return;
     const col=i===1?amber:mint;
     box(g,col,fx-.02,y,mz,.1,.18,2.4);                                   // the true level tick
   });}
  // Palm outlet (after v0.447): recessed layered rock face and rocky returns from the Blender kit
  // assets/PalmOutlet.glb (source ../Joelbot/join585/art). All three pipes are built in gap-outlet-collar.js.
  // Plain boxes stand in for the outlet beds until the kit is in (and stay if it never loads).
  yield;const f=d.feed.spout,outletHold=group(live);yield;outletHold.name='Palm outlet fallback';
  yield;for(const b of [d.westWall,...d.feed.returns,...d.feed.cap]){
    yield;const m=box(outletHold,0xb46e46,b.x-O,b.h-b.thickness/2,b.z,b.w,b.thickness,b.d);
    yield;stoneSkin(m,ROCK.wet,'Fallback · Palm outlet retaining');
  }
  // Closes the old dead-end strip until the fitted wall is in, and stays if it never loads.
  yield;const closeHold=group(live),shut=d.feed.closure;yield;closeHold.name='Gap bank closure fallback';
  yield;stoneSkin(box(closeHold,0xb46e46,shut.x-O,shut.h-shut.thickness/2,shut.z,shut.w,shut.thickness,shut.d),ROCK.natural,'Fallback · Gap bank closure');
  yield;const {palm:palmFace,canopy:face,works:lower}=outletFaces(d.feed),outletPipe=gapOutletPipes();
  yield;for(const [name,at] of [['Palm Gap outlet',palmFace],['Canopy Gap outlet',face],['Filter Works Gap outlet',lower]])
    live.add(stationaryRoot(outletPipe(name,at)));
  yield;live.add(stationaryRoot(outletPipe.cover([face,lower])));
  yield;const discharge={x:face.x-1.9,y:face.y-1.6,z:face.z};
  yield;parkAsset('PalmOutlet',kit=>{
    kit.name='Palm outlet';
    // Only the kit's stone and ferns are used. Its flat-capped pipe is superseded.
    for(const name of ['Outlet_seat','Outlet_steel','Outlet_trim','Outlet_bore','Outlet_bolts']){
      const old=kit.getObjectByName(name);
      if(old?.isMesh){old.removeFromParent();old.geometry.dispose();old.material.dispose()}
    }
    kit.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;o.matrixAutoUpdate=false;o.updateMatrix()}});
    for(const name of ['Recessed_face','Rocky_returns','Back_and_lip'])
      stoneSkin(kit.getObjectByName(name),ROCK.wet,'Palm water outlet sandstone only',undefined,.45);
    const recessed=kit.getObjectByName('Recessed_face');
    if(recessed?.isMesh)openOutletRock(recessed.geometry,[palmFace]);
    live.add(kit);outletHold.removeFromParent();
    outletHold.traverse(o=>{if(o.isMesh)o.geometry.dispose()});
    // One fitted wall from the Hub shoulder to the Sun Wheel rock (source authoring/gap_west_strata.py).
    // It replaces the kit's three stone meshes and their ferns, and is open where the pipe runs into it.
    parkAsset('GapWestStrata',wall=>{
      const rock=wall.getObjectByName('GapWestStrata'),leaves=wall.getObjectByName('GapWestLeaves');
      if(!rock?.geometry?.attributes.color||!leaves?.geometry?.attributes.color||rock.userData.gapWest!==1)return;
      stoneSkin(rock,ROCK.natural,'Gap west wall · fitted ledges',undefined,.24,true);
      openOutletRock(rock.geometry,[palmFace]);
      leaves.material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
      rock.castShadow=rock.receiveShadow=leaves.castShadow=leaves.receiveShadow=true;
      for(const o of [rock,leaves]){o.updateMatrix();o.matrixAutoUpdate=false}
      measuredTightMesh(rock);wall.name='Gap · fitted west wall';live.add(wall);
      for(const name of ['Recessed_face','Rocky_returns','Back_and_lip','Ledge_ferns']){
        const old=kit.getObjectByName(name);
        if(old){old.removeFromParent();old.geometry.dispose()}
      }
      closeHold.removeFromParent();closeHold.traverse(o=>{if(o.isMesh)o.geometry.dispose()});
    },'0.1063.0-dev');
  },'0.585.0-dev');
  // The flow (gap-outlet-water.js): liquid from inside each bore, over the lip and down the established arc to the
  // current water or the dry floor, with its whitewater at the landing. It grows out of the mouth at the activation
  // beat; a restored save starts with it already running. All gates and clocks stay here.
  yield;const stream=(()=>{
    const pipes=gapOutletWater(live,(x,z)=>d.feed.seabed.height(x,z));
    const palmPour=pipes.outlet('Palm outlet stream','Palm outlet splash',1,palmFace,f);
    const courtPour=pipes.outlet('Canopy Gap stream','Canopy Gap splash',-1,face,discharge);
    const worksPour=pipes.outlet('Filter Works Gap stream','Filter Works Gap splash',lower.heading,lower,d.feed.worksOutlet.lip,true);
    const seenBy=(camera,pour)=>mayShow(camera,pour.stream,pour.sphere);
    let started=null,seen=false;
    return (time,base,camera)=>{
      pipes.tick(time);
      const worksAge=works.gapAge();
      // feedGapFromCanopy independently owns the upper outlet.
      const courtOn=d.pumps>=2&&CN.fill===1&&CN.river.surface>=CN.levels.water;
      if(worksAge>0||courtOn)camera.getWorldDirection(coneAxis);
      worksPour.show(worksAge>0&&seenBy(camera,worksPour),base,worksAge);
      courtPour.show(!!courtOn&&seenBy(camera,courtPour),base,Infinity);
      const on=d.pumps>=1;
      if(!on){started=null;palmPour.show(false);seen=true;return}
      if(started===null)started=seen?time:-1e9;   // live activation grows from the mouth; a restored save is already running
      seen=true;
      const age=(time-started)*1.15;
      palmPour.show(age>.02,base,age);
    };
  })();

  yield;const updateGapPontoons=gapPontoonView(live,d);
  // Wall-mounted rungs only. Neither exit extends across the channel.
  yield;const originalLadders=group(live);
  yield;originalLadders.name='Gap · original recovery ladders fallback';
  yield;for(const l of [d.plazaReturn,d.bankClimb]){
    yield;const x=l.x-O,h=l.y1-l.y0,z=l.z+(l.rungOffset||0);
    yield;for(const side of [-1,1]){
      yield;const u=x+side*l.half;
      yield;rod(originalLadders,navy,u,l.y0+h/2+.21,z,.088,h+.42);
      yield;for(const y of [l.y0+.24,l.y1-.25]){
        yield;box(originalLadders,navy,u,y,z-l.nz*.24,.17,.16,.55);
      }
      yield;rod(originalLadders,amber,u,l.y1+.42,z,.09,.34);
    }
    yield;const n=Math.ceil(h/.52);
    yield;for(let j=0;j<n;j++)rod(originalLadders,j===n-1?amber:0xcbd9d6,x,l.y1-.16-j*h/n,z,.065,2*l.half).rotation.z=Math.PI/2;
  }

  yield;const ladderBackup=bake(originalLadders);
  // These two assets are made on the archived exact rebound frames.
  // If the route geometry ever moves, keep runtime original rungs.
  yield;const validLadder=(l,x,y0,y1,z,nz)=>l.x-O===x&&l.y0===y0&&l.y1===y1&&
    Math.abs(l.z+(l.rungOffset||0)-z)<1e-5&&l.nx===0&&l.nz===nz&&l.half===1;
  yield;if(validLadder(d.plazaReturn,0,0,8,-40.12,-1)&&validLadder(d.bankClimb,8,6.85,9.5,-63.9,1))
    parkAsset('GapLadderAssembly',kit=>{
      const m=kit.getObjectByName('GapLadderAssembly');
      if(!m?.isMesh||m.userData.ladderZones!==2||m.userData.originalRungCount!==22||!m.geometry.attributes.color)return;
      kit.updateMatrixWorld(true);
      const b=new T.Box3().setFromObject(kit);
      if(b.min.x< -1.14||b.max.x>9.14||b.min.y<-.02||b.max.y>10.09||
         b.min.z< -64.36||b.max.z> -39.93)return;
      ladderFinish(m,d.water,finishAsset?.existingProbe?.());
      kit.name='Gap · formed recovery ladder kit';
      m.castShadow=m.receiveShadow=true;
      live.add(kit);originalLadders.removeFromParent();
      ladderBackup.geometry.dispose();ladderBackup.material.dispose();
    },'gap-ladder-a1');
  // The shared ride path is in world coordinates. Keep the static supports
  // local to the greybox, clear of the trail and its underpass.
  yield;const chuteRoot=group(live,-O,0,0),summitMounts=new T.Group(),kitPosts=[],kitShells=[],palmShells=new Map(),flumeFrames=[];
  yield;const palmWater=palmFlow(benchTag(group(live,-O,0,0),'slideWater'),d,splashdown.height);
  yield;const bays=launchBays(chuteRoot,d);
  function* palmLeg(course){
    const i=chuteRoot.children.length,animate=yield* flumeSteps(chuteRoot,course,'palm',null,0,palmWater.lanes.get(course));
    benchTag(chuteRoot.children[i+1],'slideWater');  // flume() adds [fixed, wet]
    const film=chuteRoot.children[i+1].children[0];
    const fallback=launchShoe(live,SF.trays[d.palm.courses.indexOf(course)],course,O,film,course===d.palm.courses[0]);
    bays.bind(course,film,fallback);
    palmShells.set(course,chuteRoot.children[i].children[0]);
    chuteRoot.children[i].children[0].userData.fixedSun=true;
    flumeFrames.push([chuteRoot.children[i+2].children[0],'Palm rails']);
    return animate;
  }
  yield;const animateSlide=yield* palmLeg(d.slide);
  yield;const orangeSections=[],summitPorts=[],summitSurfaces=[],roofs=[];
  const outletPhase=d.orange.length+d.orange.bowl.course.route.length;
  let summitRailA=null;
  function* summitLeg(leg){
    const i=chuteRoot.children.length,animate=yield* flumeSteps(chuteRoot,leg,'summit',summitPorts,
      leg===d.orange?0:outletPhase);
    benchTag(chuteRoot.children[i+1],'slideWater');
    if(leg===d.orange)bays.bind(leg,chuteRoot.children[i+1].children[0]);
    orangeSections.push(chuteRoot.children[i]);
    for(const m of chuteRoot.children[i].children)m.userData.fixedSun=true;
    if(leg===d.orange.next&&d.summitLayout?.wide)for(const m of chuteRoot.children[i].children)yield* registerSummitReturnBounds(m);
    flumeFrames.push([chuteRoot.children[i+2].children[0],'Summit rails']);
    if(leg===d.orange)summitRailA=chuteRoot.children[i+2].children[0];
    if(leg===d.orange)summitSurfaces.push(...chuteRoot.children[i].children,chuteRoot.children[i+1].children[0],chuteRoot.children[i+2].children[0]);
    return animate;
  }
  yield;const animateOrange=yield* summitLeg(d.orange);
  yield;const animateOrangeB=yield* summitLeg(d.orange.next);
  // Summit Slide dressing follows the same spans as the ride.
  yield;let summitLighting;
  yield;const animateOrangeKit=yield* (function*(){
    const tubeMat=new T.MeshPhongMaterial({color:0x0d2a5c,shininess:95,specular:0x6688cc,side:T.DoubleSide});
    const ringMat=new T.MeshPhongMaterial({color:0xffc21a,shininess:60}),wireMat=new T.MeshPhongMaterial({color:0xd6e6f0,transparent:true,opacity:.55,side:T.DoubleSide,wireframe:true});

    const R=2.35,C=.8,g2=group(chuteRoot),inserts=[],safetyArcs=[],cols=[0xffe11a,0x3bff5a,0xff8a1a,0xff4fa0,0x3a8cff];
    const V=(q,dy=0)=>new T.Vector3(q.x,q.y+dy,q.z),frame=(q,n)=>{const t=V(n).sub(V(q)).normalize(),up=new T.Vector3(0,1,0),side=new T.Vector3().crossVectors(t,up).normalize(),u=new T.Vector3().crossVectors(side,t).normalize();return {t,side,u}};
    const inB=(b,x,z)=>b.contains?b.contains(x,z):Math.abs(x-b.x)<b.w/2&&Math.abs(z-b.z)<b.d/2;
    // Static flume fixtures ignore the moving Gap pontoons.
    // Cheap vertical bounds first; custom horizontal predicates can be expensive.
    const solid=(q)=>d.platforms.some(b=>b.kind!=='canopyFloat'&&!b.orangeShell&&!b.broken&&b.h-(b.thickness||1.6)<q.y&&(b.topAt||b.h>q.y+3.4)&&inB(b,q.x,q.z)&&(b.topAt?b.topAt(q.x,q.z):b.h)>q.y+3.4);
    // Firm ground under a point (thin decks, bridges and rails don't carry supports), or the gap floor.
    const ground=(x,z,below)=>{let best=0,thin=false;for(const b of d.platforms){if(b.kind==='canopyFloat'||b===H.reeds.rim||b.orangeShell||b.broken||(!b.topAt&&!(b.h<below&&b.h>=best))||!inB(b,x,z))continue;const top=b.topAt?b.topAt(x,z):b.h;if(top<below&&top>=best){best=top;thin=(b.thickness||1.6)<2.5}}return thin?null:best};
    const legs=[d.orange,d.orange.next],B=d.orange.bowl;
    yield;for(const P of legs){
      const L=P.length,at=s=>P.path(Math.max(0,Math.min(1,s/L))),pts=(a,b,step=1)=>{const o=[];for(let s=a;s<=b+1e-6;s+=step)o.push(at(s));return o};
      const bore=(a,b,guard)=>{
        const rings=pts(a,b,1);
        if(rings.length<2)return;
        if(guard)rings.push(at(b));
        const curve=new T.CatmullRomCurve3(rings.map(q=>q.roll?new T.Vector3(...P.section(q,0,C)):V(q,C)));
        if(guard)return orangeGuard(g2,P,curve,R,at,a,b);
        const m=new T.Mesh(new T.TubeGeometry(curve,rings.length*2,R,18,false),tubeMat);
        m.castShadow=false;g2.add(m);roofs.push(m);
      };
      yield;for(const [a,b,t] of P.spans){
        if(t==='t'||t==='u')bore(a,b,t==='u');
        if(t==='t')for(let s=a+1.5,k=0;s<b-1;s+=2.2,k++){const q=at(s),f=frame(q,at(s+.5)),ang=(k*2.39)%(Math.PI*2);
          if(Math.sin(ang)<-.45)continue;
          inserts.push({s,ang,p:V(q,C).addScaledVector(f.side,Math.cos(ang)*(R-.05)).addScaledVector(f.u,Math.sin(ang)*(R-.05)),
            c:cols[k%cols.length],len:Math.min(2.7+((k*7)%3)*.5,2*(s-a-.12),2*(b-s-.12))})}
        if(t==='n'){const P2=pts(a,b,.6);const pos=[],idx=[];const seg=12;P2.forEach((q,i)=>{const f=frame(q,at(a+.6*i+.5));
            for(let j=0;j<=seg;j++){const th=Math.PI*(.12+.76*j/seg),v=f.side.clone().multiplyScalar(Math.cos(th)*R).add(f.u.clone().multiplyScalar(Math.sin(th)*R)).add(V(q,C));pos.push(v.x,v.y,v.z)}
            if(i)for(let j=0;j<seg;j++){const A=(i-1)*(seg+1)+j,B2=i*(seg+1)+j;idx.push(A,B2,A+1,A+1,B2,B2+1)}});
          const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(idx);g2.add(new T.Mesh(geo,wireMat));
          for(let s=a;s<=b;s+=3){const q=at(s),f=frame(q,at(s+.5));const arc=[];for(let j=0;j<=10;j++){const th=Math.PI*(.12+.76*j/10);const v=f.side.clone().multiplyScalar(Math.cos(th)*R).add(f.u.clone().multiplyScalar(Math.sin(th)*R)).add(V(q,C));arc.push([v.x,v.y,v.z])}safetyArcs.push(tube(g2,0x2b4a7a,arc,.06))}}
        // Portals where a tunnel span enters or leaves solid rock.
        if(t==='t'){let was=solid(at(a));for(let s=a+.5;s<=b;s+=.5){const q=at(s),now=solid(q);if(now!==was){const f=frame(q,at(s+.5)),m=new T.Mesh(new T.TorusGeometry(R+.35,.32,10,28),ringMat);m.position.copy(V(q,C));m.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),f.t);g2.add(m);was=now}}}
      }
    }
    // Nearby fixed safety arcs share the same slide-space vertex and index
    // streams, material and shadow flags. No transformation or simplification.
    yield;{
      const cells=new Map();
      for(const m of safetyArcs){
        const geo=m.geometry;
        if(m.parent!==g2||!m.visible||m.material.transparent||m.material.color?.getHex()!==0x2b4a7a||
           geo.type!=='TubeGeometry'||geo.attributes.position.count!==616||geo.index?.count!==3300||
           m.position.lengthSq()||!m.quaternion.equals(new T.Quaternion())||!m.scale.equals(new T.Vector3(1,1,1))||
           !m.castShadow||!m.receiveShadow)continue;
        geo.computeBoundingBox();
        const c=geo.boundingBox.getCenter(new T.Vector3()),key=Math.floor(c.x/14)+','+Math.floor(c.z/14);
        if(!cells.has(key))cells.set(key,[]);cells.get(key).push(m);
      }
      for(const [key,ms] of cells){
        if(ms.length<2||ms.some(m=>m.material!==ms[0].material))continue;
        yield;const geo=mergeGeometries(ms.map(m=>m.geometry),false);if(!geo)continue;
        const batch=new T.Mesh(geo,ms[0].material);batch.name='Summit arc cell '+key;
        batch.castShadow=batch.receiveShadow=true;g2.add(batch);
        for(const m of ms){g2.remove(m);m.geometry.dispose()}
      }
    }
    yield;const light=tunnelLight(scene,d.orange,inserts);
    summitLighting=light;
    yield;for(const m of summitSurfaces)light.surface(m,m.material.transparent?'film':'shell');
    yield;for(const m of roofs)light.surface(m,'roof');
    yield;stripLights(g2,inserts,d.orange);
    const bowlStart=g2.children.length;
    const outletRim={};
    yield;const animateBowl=yield* summitModelSteps(g2,d.orange,flumeFilmProfile,outletRim);
    const shell=[];
    for(const obj of g2.children.slice(bowlStart))obj.traverse(o=>{
      if(o.isMesh&&!o.material.transparent)shell.push(o);
    });
    // Cast from the installed bowl while the asset loads or stays procedural.
    // Replacement hides the four grids. Keep the shared rim, lips and portal
    // rolls (3,5,10,14,19), excluding duplicate linings and painted stripes.
    const grids=[[0,17157],[4,2401],[9,7987],[13,1078]];
    const knownBowl=shell.length===22&&grids.every(([i,n])=>shell[i].geometry.attributes.position.count===n);
    if(knownBowl)for(const i of [0,1,2,3,4,5,6,7,8,9,10,12,13,14,18,19]){
      const m=shell[i];
      m.castShadow=m.userData.fixedSun=true;
    }
    // Keep the procedural surfaces for the saddle fit and as a load fallback.
    yield;parkAsset('SummitFlume',art=>{
      if(d.summitLayout)return; // The authored shell is cut to the original start.
      if(art.getObjectByName('Approach')?.userData.palmBank!==311)return;
      const pieces=['Dish','Inlet','Outlet','Approach','Return','Couplers'];
      if(!knownBowl)return;
      if(pieces.some(key=>!art.getObjectByName(key)?.isMesh))return;
      if(orangeSections.some(g=>g.children[0]?.material.color?.getHex()!==0x174078))return;
      // Keep the complete procedural shell on screen during asynchronous
      // exact fitting; the authored replacement only appears at commit.
      const trace=globalThis.__assetTrace;
      if(trace)trace.pending++;
      void (async()=>{
      let started=performance.now(),committed=false,legacy=null;
      const mark=()=>{const end=performance.now();if(trace){trace.events.push({name:'SummitFlume fit',phase:'install',start:started,end,ms:end-started});if(trace.events.length>600)trace.events.shift()}};
      const yieldSlice=async()=>{mark();await new Promise(r=>setTimeout(r,0));started=performance.now()};
      yieldSlice.needed=()=>performance.now()-started>=5;
      try{
      await yieldSlice();
      const satin=new T.MeshStandardMaterial({vertexColors:true,roughness:.43,side:T.DoubleSide});
      art.traverse(o=>{if(o.isMesh)o.material=satin});
      // The open dish is a single skin, wound toward the rider. Tint only its
      // reverse face before lighting, retaining the rim hardware. The inlet
      // sleeve is wound outward, so that tint would paint its lining blue.
      const bowlSkin=satin.clone();
      bowlSkin.onBeforeCompile=shader=>{
        shader.uniforms.hullBlue={value:new T.Color(0x174078)};
        shader.fragmentShader='uniform vec3 hullBlue;\n'+shader.fragmentShader.replace(
          '#include <color_fragment>',
          '#include <color_fragment>\nif (!gl_FrontFacing) diffuseColor.rgb=hullBlue;');
      };
      art.getObjectByName('Dish').material=bowlSkin;
      // The GLTF loader only enables receiving shadows. Restore the opaque
      // bowl pieces' real cast shadow when replacing the procedural meshes.
      for(const name of ['Dish','Inlet','Outlet'])art.getObjectByName(name).castShadow=true;
      art.visible=false;chuteRoot.add(art);
      const collars=await laceInlet(art.getObjectByName('Inlet'),shell[2],shell[11],yieldSlice);
      if(collars){collars.material=satin.clone();Object.assign(collars.material,{side:T.FrontSide,shadowSide:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:4})}
      else console.warn('Summit inlet edges unmatched');
      // Refit the same authored approach arrays while the fallback is still visible.
      const geo=art.getObjectByName('Approach').geometry,p=geo.attributes.position,q=orangeSections[0].children[0].geometry.attributes.position;
      const validApproach=p.count===15048&&q.count===695*6;
      if(validApproach){
          const old=[],delta=[];
          for(let j=0;j<300;j++){
            if(j%64===0&&yieldSlice.needed())await yieldSlice();
            const at=(a,k)=>new T.Vector3().fromBufferAttribute(a,k);
            const mid=at(p,j*10+4).lerp(at(p,j*10+5),.5);
            old.push(mid);
            delta.push(at(q,j*6+2).lerp(at(q,j*6+3),.5).sub(mid));
          }
          const shift=(attr,k,v)=>attr.setXYZ(k,attr.getX(k)+v.x,attr.getY(k)+v.y,attr.getZ(k)+v.z);
          // Immutable authored station centers. A z-only squared lower
          // bound can reject knots without changing exact distances or ties.
          const order=old.map((v,i)=>({v,i})).sort((a,b)=>a.v.z-b.v.z||a.i-b.i);
          function closest(m){
            let lo=0,hi=order.length;
            while(lo<hi){const i=(lo+hi)>>1;if(order[i].v.z<m.z)lo=i+1;else hi=i}
            let best=Infinity,index=0,left=lo-1,right=lo;
            while(left>=0||right<order.length){
              const a=left>=0?(order[left].v.z-m.z)**2:Infinity,b=right<order.length?(order[right].v.z-m.z)**2:Infinity;
              if(Math.min(a,b)>best)break;
              const {v,i}=a<=b?order[left--]:order[right++];
              const gap=v.distanceToSquared(m);
              if(gap<best||gap===best&&i<index){index=i;best=gap}
            }
            return delta[index];
          }
          for(let k=12168;k<15048&&p.getZ(k)<-65;k+=60){
            const centre=new T.Vector3().fromBufferAttribute(p,k+2).lerp(new T.Vector3().fromBufferAttribute(p,k+3),.5);
            const v=closest(centre);for(let m=0;m<60;m++)shift(p,k+m,v);
          }
          for(let j=0;j<300;j++){
            if(j%64===0&&yieldSlice.needed())await yieldSlice();
            for(let k=0;k<10;k++){
              const n=j*6+Math.ceil(k/2);
              p.setXYZ(j*10+k,q.getX(n),q.getY(n),q.getZ(n));
            }
            for(const a of [6760,9464])for(let m=0;m<4;m++)shift(p,a+4*j+m,delta[j]);
          }
          const joints=art.getObjectByName('Couplers').geometry,cp=joints.attributes.position;
          // SummitFlume 311 packs nine tunnel collars followed by eight
          // obsolete 18-sided sleeve rings (5 strips × 18 quads per ring).
          if(cp.count===3230&&joints.index?.count===9180)joints.setDrawRange(0,9*5*18*6);
          // First collar was keyed to the old entrance at the bend.
          for(let k=0;k<cp.count;k++){
            if(k%64===0&&yieldSlice.needed())await yieldSlice();
            if(cp.getZ(k)>-67)continue;
            shift(cp,k,closest(new T.Vector3().fromBufferAttribute(cp,k).add(new T.Vector3(0,-1.19,0))));
          }
          for(const a of [geo,joints]){if(yieldSlice.needed())await yieldSlice();a.computeVertexNormals();a.computeBoundingBox();a.computeBoundingSphere()}
      }
      if(yieldSlice.needed())await yieldSlice();
      legacy=[...shell,...orangeSections.flatMap(g=>g.children.slice(0,2)),...roofs].map(m=>({m,material:m.material,visible:m.visible,cast:m.castShadow,receive:m.receiveShadow,fixed:m.userData.fixedSun}));
      // One final commit; all existing ride targets remain untouched.
      for(const [i] of grids)shell[i].visible=false;
      const downFacingSkin=satin.clone();
      downFacingSkin.customProgramCacheKey=()=> 'summit-blue-front';
      downFacingSkin.onBeforeCompile=shader=>{
        shader.uniforms.hullBlue={value:new T.Color(0x174078)};
        shader.fragmentShader='uniform vec3 hullBlue;\n'+shader.fragmentShader.replace(
          '#include <color_fragment>',
          '#include <color_fragment>\nif (gl_FrontFacing) diffuseColor.rgb=hullBlue;');
      };
      galleryRigidFinish(bowlSkin);galleryRigidFinish(downFacingSkin);
      bowlSkin.customProgramCacheKey=()=> 'summit-blue-back';
      // These extant grid patches bridge the three authored meshes; their
      // previous missing cast flags left actual holes in the projected shape.
      // The two connector hulls (12, 18) are outside skins only, so their inner
      // face cannot fight the lining they close onto at each bowl ring.
      const hullSkin=satin.clone(),outletHull=satin.clone();
      hullSkin.side=T.BackSide;outletHull.side=T.FrontSide;
      hullSkin.shadowSide=outletHull.shadowSide=T.DoubleSide;
      for(const [i,o] of shell.entries())if(o.visible){
        o.material=[1,2].includes(i)?downFacingSkin:i===12?hullSkin:i===18?outletHull:[6,7,8,11,17].includes(i)?bowlSkin:satin;
        // The linings (11, 17) take the same shadow as the skin across the ring.
        if([1,2,6,7,8,11,12,17,18].includes(i))o.receiveShadow=true;
      }
      const enamel=new T.MeshStandardMaterial({color:0xff7919,roughness:.4,side:T.DoubleSide});
      const blue=new T.MeshStandardMaterial({color:0x143564,roughness:.49,side:T.DoubleSide});
      const casing=new T.MeshStandardMaterial({vertexColors:true,roughness:.59,side:T.DoubleSide});
      for(const [i,group] of orangeSections.entries()){
        const [lower,upper]=group.children;
        const replacement=art.getObjectByName(i?'Return':'Approach');
        replacement.castShadow=lower.castShadow;replacement.userData.fixedSun=true;
        replacement.material=casing;
        if(!i&&!validApproach){replacement.visible=false;upper.material=enamel;continue}
        lower.visible=false;
        upper.material=i?enamel:enamel.clone();
        if(!i){light.surface(upper,'shell');light.surface(replacement,'shell')}
      }
      for(const o of roofs){o.material=blue;light.surface(o,'roof')}
      art.visible=true;committed=true;
      // First leg only, after its final enamel and tunnel light are installed.
      // 52.25 keeps the north lip in the adjacent cell instead of a one-triangle draw.
      const lining=orangeSections[0].children[1];
      if(validApproach&&lining.geometry.index?.count===135042&&lining.geometry.attributes.position.count===25498&&
         lining.material.isMeshStandardMaterial&&!lining.material.displacementMap&&
         lining.material.onBeforeCompile[Symbol.for('joelbot.occlusionRigid')]===true)
        void staticSpatialBatchSliced(lining,52.25,'Summit lining cells');
      // The six validated procedural grids may still serve CPU saddle
      // raycasts, but their successfully replaced draws never return.
      // Free only their renderer buffers; retain every CPU attribute.
      for(const prior of legacy){
        const mesh=prior.m,geo=mesh.geometry;
        if(prior.visible&&!mesh.visible&&[17157,2401,7987,1078,4170,1872].includes(geo.attributes.position.count))geo.dispose();
      }
      }finally{
        mark();if(trace)trace.pending--;
        if(!committed){
          art.removeFromParent();
          for(const v of legacy??[]){Object.assign(v.m,{material:v.material,visible:v.visible,castShadow:v.cast,receiveShadow:v.receive});if(v.fixed===undefined)delete v.m.userData.fixedSun;else v.m.userData.fixedSun=v.fixed}
        }
      }
      })().catch(error=>{if(trace)trace.failures.push({name:'SummitFlume fit',error:String(error).slice(0,120)});console.warn('Keeping procedural SummitFlume',error)})
    },'0.311.0-dev');
    // Cosmetic underside only. The inner bowl, saddle ray targets and ride
    // stay on the original mount even if this separate skin cannot load.
    yield;parkAsset('SummitFairing',fairing=>{
      const enamel=new T.MeshStandardMaterial({vertexColors:true,roughness:.45,side:T.DoubleSide});
      const underside=new T.MeshStandardMaterial({color:0x174078,roughness:.45,side:T.DoubleSide});
      fairing.traverse(o=>{if(o.isMesh){o.material=/^Clamping[ _]sleeve/.test(o.name)?enamel:underside;if(/^Convex[ _]fairing/.test(o.name))o.castShadow=true}});
      chuteRoot.add(fairing);
    },'0.296.0-dev');
    yield;if(B.guard){
      const weave=summitGuard(chuteRoot,B);
      // Inside the existing slide group for atlas visibility, after the saddle scan.
      summitReturnNet(g2,d.orange.next,outletRim,weave);
    }
    yield;kitShells.push(...shell);
    g2.add(summitMounts);
    // Anchor only on dry ground clear of the folded return tube.
    yield;for(const a of [.2,1.2,2.45,3.2,4.4,5.3]){
      const p=B.course.polar(a,B.course.tangentRadius,0);
      const q=B.world({...p,y:B.course.height(p)-.235});
      const foot=ground(q.x,q.z,q.y-1);
      if(foot===null||foot>=q.y-1||d.wave.contains(q.x,q.z))continue;
      if(B.course.route.track.some(s=>{
        const r=B.world(s);
        return r.y<q.y-.5&&Math.hypot(r.x-q.x,r.z-q.z)<2.55;
      }))continue;
      // Saddle follows the pitched underside, keeping the vertical
      // post clear of the riding surface even at its downhill edge.
      const shaft=rod(g2,0x2b3f66,q.x,(q.y+foot)/2,q.z,.26,q.y-foot);
      const pad=rod(g2,0x2b3f66,q.x,q.y,q.z,.39,.268,.30);pad.rotation.x=B.pitch;
      kitPosts.push({...q,foot,dish:true,face:Math.atan2(B.z-q.z,q.x-B.x),retire(){shaft.visible=pad.visible=false}});
    }
    // Supports from the hub (sketch1): slim columns on firm ground under the open, raised spans; none through another
    // trough, the teal slide or the bowl.
    {
      yield;const others=[];for(const P of [...legs,d.slide])for(let i=0;i<=600;i++)others.push(P.path(i/600));
      yield;const spots=[],hangers=group(g2);
      const shift=d.summitLayout?.shift??0;
      for(const P of legs){for(let s=4+(P===d.orange?shift%7.5:0);s<P.length-2;s+=7.5){yield;const tag=P.tagAt(s);if(tag==='t')continue;
        // Cull before either support feed. Move the last foot to the
        // centre of the outboard rock return (x -49.4, top 24).
        const overCourt=P===d.orange&&s>=379+shift-1e-6&&s<=409+shift+1e-6;
        if(overCourt&&Math.abs(s-409-shift)>1e-6)continue;
        const q=P.path((overCourt?412.08+shift:s)/P.length);
        if(Math.hypot(q.x-B.x,q.z-B.z)<B.R+3)continue;
        if(d.wave.contains(q.x,q.z)){
          const frame=at=>{
            const x=q.x+at*Math.cos(q.face),z=q.z-at*Math.sin(q.face);
            return [x,z,[d.canopy.terrace,...d.canopy.bridges].some(deck=>deck.contains(x,z)),q.y-.54+at*.26*q.bank];
          };
          const left=frame(-2.11),right=frame(2.11);
          // Hang a crossmember from the promenade when both brackets
          // are under it. Leave the rest of the span clear of pool posts.
          if(P===d.orange.next&&q.y<15.7&&left[2]&&right[2]){
            for(const [x,z,,y] of [left,right])rod(hangers,0x2b3f66,x,(y+19)/2,z,.12,19-y);
            tube(hangers,0x2b3f66,[[left[0],left[3],left[1]],[right[0],right[3],right[1]]],.18);
          }
          continue;
        }
        // Keep the original support search height. The visible saddle is
        // fitted separately, including at the custom inlet/outlet grids.
        const cut=P.bowlCut*P.length/(P.track.length-1);
        const connector=P===d.orange?s>cut:s<cut;
        const y0=q.y-(q.roll ? .39/Math.cos(q.roll)-.075 : .55),gy=ground(q.x,q.z,y0-.5);if(gy===null||y0-gy<2.5)continue;
        if(others.some(o=>o.y<y0-1&&o.y>gy&&Math.hypot(o.x-q.x,o.z-q.z)<2.6))continue;
        // v0.247: no column stands on the public Palm River path (paving x -112..-50, z -10.5..5.3).
        if(q.x-O>-112&&q.x-O<-50&&q.z>-10.5&&q.z<5.3)continue;
        const hull=connector?null:orangeSections[P===d.orange?0:1].children[0];
        spots.push([q.x,gy,q.z,y0-gy,q.face,hull,1-.15*Math.abs(q.roll||0)])}}
      yield;if(hangers.children.length)bake(hangers).castShadow=false;
      const geo=new T.CylinderGeometry(.22,.3,1,10),im=new T.InstancedMesh(geo,new T.MeshPhongMaterial({color:0x2b3f66,shininess:40}),spots.length),M=new T.Matrix4();
      spots.forEach(([x,y,z,h],i)=>{M.makeScale(1,h,1).setPosition(x,y+h/2,z);im.setMatrixAt(i,M)});im.castShadow=false;g2.add(im);
      let remaining=spots.length;
      spots.forEach(([x,foot,z,h,face,hull,width],i)=>{
        kitPosts.push({x,z,y:foot+h,foot,face,hull,width,retire(){
          if(!--remaining)im.visible=false;
          im.setMatrixAt(i,new T.Matrix4().makeScale(0,0,0).setPosition(x,foot,z));im.instanceMatrix.needsUpdate=true;
        }});
      });
    }
    yield;summitHoops(g2,d.orange.next);
    yield;const pump=pressureJets(g2,summitPorts);
    yield;const swirl=bowlJets(g2);
    yield;const spill=summitRunoff(g2,d.orange.next,d.fountain,flumeFilmProfile,outletPhase);
    return (t,flow,sceneAge,openingFlow,camera)=>{
      animateBowl(t,flow);
      pump(t,flow,camera);
      swirl(flow);
      spill(t,flow,sceneAge,openingFlow,camera);
    };
  })();
  yield;const stationView=palmStationView(live,d,player,finishAsset);
  yield;const sideFlumes=[];
  for(const course of d.palm.leads){yield;sideFlumes.push(yield* palmLeg(course))}
  yield* palmOutlets(chuteRoot,d.palm,palmShells,finishAsset);
  yield;const railCells=[];
  // The baked support/rail meshes are static, and tunnel-light attributes
  // have already been applied. Split only these five proven oversized batches.
  yield;for(const [mesh,label] of flumeFrames){
    yield;mesh.userData.fixedSun=true;
    if(mesh===summitRailA)registerSummitRail(mesh);
    yield;const cells=yield* spatialBatchSteps(mesh,label,32);yield;if(cells){
      railCells.push(cells);
      for(const m of cells.children)measuredTightMesh(m);
      // This exact authored cell is repeatedly sphere-visible but box-hidden
      // at the basin/overlook. Keep all original triangles and shadow bounds.
      if(label==='Summit rails')for(const m of cells.children)if(m.name==='Summit rails 11,-2'&&m.geometry.index.count===52992)tightStaticFrustum(m,true);
    }
  }
  // Keep the simple poles available until each individual mount has a valid fit.
  yield;const poles=[];
  function addFlumePost(point,foot,face,width,hull,radius){
    const {x,y,z}=point;
    const slot={x,y,z,foot,face,width,hull,radius,retire(){
      fallback.setMatrixAt(slot.index,new T.Matrix4().makeScale(0,0,0));
      fallback.instanceMatrix.needsUpdate=true;
      if(!--remaining)fallback.visible=false;
    }};
    slot.index=poles.length;
    poles.push(slot);
  }
  // Clear spans at the high crossovers. No support through a lower ride.
  yield;for(const [course,posts] of [[d.slide,[30,55,103,156]], // v0.247: none stands on the public path; the last two sit behind the fence
    [d.palm.leads[0],[28,48,68,104,120]],[d.palm.leads[1],[36,56,76,96,116,136,152]]]){
    yield;for(const i of posts){
      yield;const p=course.track[i];
      yield;addFlumePost({x:p.x,y:p.y-.39,z:p.z},d.hillside.lawn.h,p.face,course.widthScale,palmShells.get(course),.24);
    }
  }
  yield;const gates=palmShutters(live,d,label,finishAsset);
  // Flume corridor (no ride yet): lit tunnel portal, underpass beyond Palm River's mouth,
  // and the alongside run in the entry channel.
  // The scenic (non-ridable) feed stops inside the Splash-side cliff.
  // There is no pipe or support left across the opened Canyon landing.
  yield;const westEnd=[-57.9,14.98,25];
  yield;const outer=tube(slideDetails,tomato,[...d.flume.under.slice(0,-3),westEnd],d.flume.radius);
  yield;const westCap=rod(slideDetails,navy,...westEnd,d.flume.radius,.09);
  yield;westCap.rotation.x=Math.PI/2;
  yield;const [fx,fy,fz]=d.flume.under[0];
  yield;const lid=rod(slideDetails,navy,fx,fy,fz,d.flume.radius+.06,.18);
  yield;lid.rotation.x=Math.atan2(12,-1.5);
  // The separate channel is outside the Canyon fan, behind the ticket ridge.
  yield;const channel=tube(slideDetails,tomato,d.flume.alongside,d.flume.radius);
  yield;const [wx,wy,wz]=d.flume.alongside[1];
  yield;rod(slideDetails,navy,wx,(wy+8)/2-.9,wz,.35,wy-8-1.6);
  yield;bake(slideDetails);
  // The two tube meshes have been baked in park-local coordinates.
  // Retain their source surfaces only for fitting the underside brackets.
  function pipePosts(mesh,stations,channel){
    const curve=mesh.geometry.parameters.path;
    const samples=curve.getSpacedPoints(384);
    mesh.position.x=O;mesh.updateMatrixWorld();
    for(const [x,z] of stations){
      let k=0,dist=Infinity;
      samples.forEach((v,i)=>{const r=Math.hypot(v.x-x,v.z-z);if(r<dist){k=i;dist=r}});
      const c=samples[k],t=curve.getTangentAt(k/384);
      // The return bends away from the second meadow post by more than a metre.
      const X=dist>.6?c.x:x,Z=dist>.6?c.z:z;
      const foot=(channel||d.hillside.lawn.contains(O+X,Z)) ? d.hillside.lawn.h : 0;
      addFlumePost({x:O+X,y:c.y-d.flume.radius,z:Z},foot,Math.atan2(t.x,t.z),.68,mesh,channel ? .35 : .45);
    }
  }
  yield;pipePosts(outer,d.flume.posts.slice(0,3),false);
  yield;pipePosts(channel,d.flume.alongside.slice(2,-1).map(([x,,z])=>[x,z]),true);
  yield;let remaining=poles.length;
  yield;const fallback=new T.InstancedMesh(new T.CylinderGeometry(1,1,1,12),paint(navy),remaining);
  yield;poles.forEach(({x,y,z,radius,foot},i)=>fallback.setMatrixAt(i,new T.Matrix4().makeScale(radius,y-foot,radius).setPosition(x,(y+foot)/2,z)));
  yield;fallback.name='Flume post fallback';yield;fallback.castShadow=fallback.receiveShadow=true;
  // Map capture can hide Orange independently of Palm and the scenic flume.
  yield;const palmMounts=palmShells.get(d.slide).parent;
  yield;palmMounts.add(fallback);
  // One rock-mounted strut, using the actual Palm hull for saddle fitting.
  yield;const elbow=d.slide.track[127];
  yield;poles.push({x:elbow.x,y:elbow.y-.39,z:elbow.z,face:elbow.face,width:d.slide.widthScale,
    hull:palmShells.get(d.slide),anchor:new T.Vector3(O-87.39,14.4,-7.72),retire(){}});
  yield;dressSummit(live,chuteRoot,[[summitMounts,kitPosts],[palmMounts,poles]],d,kitShells,seatWest,bankPanel);
  // Shared river intake and far-bank installation.
  yield;const HY=CN.hydro;
  yield;const hydro=yield* (function*(){
    const H=HY,W=H.wheel,pipeC=0x5b6b78,collar=0x3d4a55,hz=H.z,R=H.r;
    const pipe=(x0,y0,x1,y1)=>{const len=Math.hypot(x1-x0,y1-y0),m=rod(live,pipeC,(x0+x1)/2,(y0+y1)/2,hz,R,len);m.rotation.z=Math.PI/2+Math.atan2(y1-y0,x1-x0);return m};
    const mouth=(x,y,face)=>{ring(live,collar,x,y,hz,R+.12,.22).rotation.y=Math.PI/2;const m=part(live,new T.CircleGeometry(R*.9,20),0x14181c,x+face*.02,y,hz);m.rotation.y=face*Math.PI/2};
    // The bank turns diagonally here. Local +Z faces out, +X follows the coping.
    const I=H.intake,wall=group(live,I.x,I.y,hz);
    wall.name='Sun Wheel river intake';wall.rotation.y=I.yaw;
    // One metre of fine aggregate, independent of the planting RNG.
    const grit=new Uint8Array(64*64*4);
    let seed=197;
    for(let i=0;i<grit.length;i+=4){
      seed=seed*16807%2147483647;
      const v=seed/2147483647;
      grit[i]=grit[i+1]=grit[i+2]=v<.045?157:212+43*v;grit[i+3]=255;
    }
    const grain=new T.DataTexture(grit,64,64);
    grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.generateMipmaps=true;
    grain.minFilter=T.LinearMipmapLinearFilter;grain.magFilter=T.LinearFilter;grain.needsUpdate=true;
    const stone=new T.MeshStandardMaterial({vertexColors:true,map:grain,bumpMap:grain,bumpScale:.009,roughness:.94});
    const iron=new T.MeshStandardMaterial({vertexColors:true,roughnessMap:grain,metalness:.56,roughness:.67});
    const masonry=[],casting=[];
    // Bake damp toes, lime bloom and oxide variation into the two static draws.
    function cast(shape,depth,bevel,x,y,z,tint,metal=false,horizontal=false){
      const geo=new T.ExtrudeGeometry(shape,{depth,bevelThickness:bevel,bevelSize:bevel,bevelSegments:2,curveSegments:10});
      if(horizontal)geo.rotateX(-Math.PI/2);
      geo.translate(x,y,z);
      const p=geo.attributes.position,c=new T.Color(tint),colors=[];
      for(let i=0;i<p.count;i++){
        const u=p.getX(i),v=p.getY(i),w=p.getZ(i);
        const stain=.07*Math.sin(11*u+3*v)*Math.cos(5*w-u)+.04*Math.sin(23*u+7*w);
        const light=(1+stain)*(.58+.42*T.MathUtils.smoothstep(v,.1,.65));
        colors.push(c.r*light,c.g*light,c.b*light);
      }
      geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
      (metal?casting:masonry).push(geo);
    }
    // The splayed ends retreat into the slope. A single continuous bearing
    // surface spans the cheeks and screen, flush with the upper lawn.
    function course(plan,y,h,b,color){
      const s=new T.Shape(plan.map(([u,w])=>new T.Vector2(u,-w)));
      cast(s,h,b,0,y,0,color,false,true);
    }
    const capY=I.top-I.y;
    course(I.plan,capY-.145,.12,.025,0xe1cfaa);
    course([[-I.half,-I.depth],[I.half,-I.depth],[I.half,-I.chamfer],[I.half-I.chamfer+.32,-.32],
      [1.12,-.32],[1.12,-.5],[-1.12,-.5],[-1.12,-.32],
      [-I.half+I.chamfer-.32,-.32],[-I.half,-I.chamfer]],-.82,capY+.63,.035,0xad9c7e);
    // A shallow segmental arch with both jambs keyed into the slope.
    function arch(r,crown){
      const s=new T.Shape();
      s.moveTo(-r,-.83);s.lineTo(-r,crown-.26);
      s.quadraticCurveTo(-r,crown-.09,-r*.72,crown-.055);
      s.quadraticCurveTo(0,crown+.055,r*.72,crown-.055);
      s.quadraticCurveTo(r,crown-.09,r,crown-.26);s.lineTo(r,-.83);
      return s;
    }
    function surround(inner,outer){
      const s=inner,points=outer.getPoints(10).reverse();
      for(const p of points)s.lineTo(p.x,p.y);
      s.closePath();return s;
    }
    const front=I.half-I.chamfer;
    const lintel=new T.Shape();
    lintel.moveTo(-front,-.83);lintel.lineTo(-front,capY-.185);lintel.lineTo(front,capY-.185);lintel.lineTo(front,-.83);
    cast(surround(arch(1.15,.66),lintel),.32,.024,0,0,-.35,0xcbb48e);
    // Mitred returns close the triangular joints behind the two front corners.
    for(const sign of [-1,1])course([[sign*front,0],[sign*(front+.34),-.34],[sign*front,-.34]],-.82,capY+.63,.02,0xcbb48e);
    cast(surround(arch(1.035,.56),arch(1.14,.65)),.37,.014,0,0,-.43,0x48746b,true);
    cast(arch(1.11,.63),.04,.006,0,0,-.436,0x0c2023,true);
    const fin=new T.Shape();
    fin.moveTo(-.021,-.76);fin.lineTo(-.021,0);fin.lineTo(.021,0);fin.lineTo(.021,-.76);
    for(let n=-4;n<=4;n++)cast(fin,.105,.009,n*.214,.599-.085*(n/4)**2,-.225,0x64847b,true);
    for(const [pieces,mat] of [[masonry,stone],[casting,iron]]){
      const geo=mergeGeometries(pieces,false);
      part(wall,geo,mat);for(const p of pieces)p.dispose();
    }
    // Exposed span across the closed slot between the court rim and the brown wall (same pipe), on two brackets.
    pipe(H.rim,20.4,H.wallE,20.3);for(const x of [44.5,41.5])box(live,collar,x,19.2,hz,.5,2,.5);
    ring(live,collar,H.wallE+.05,20.3,hz,R+.12,.22).rotation.y=Math.PI/2;ring(live,collar,H.rim-.05,20.4,hz,R+.12,.22).rotation.y=Math.PI/2;
    yield;const updateWorks=yield* sunWorks(live,H,BANKH);
    // Broken wavelets converge on the screen. Phase advances toward decreasing radius.
    const draw=new T.ShaderMaterial({
      uniforms:{time:{value:0},strength:{value:0}},transparent:true,depthWrite:false,
      vertexShader:`varying vec2 p;
        void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec2 p;uniform float time,strength;
        void main(){
          float d=1.25-p.y;
          float r=length(vec2(p.x*.77,d+.46));
          float phase=13.*r+time*3.7+.54*sin(p.x*6.+time);
          float crest=smoothstep(.48,1.,sin(phase));
          float broken=.55+.45*sin(8.*p.x+2.1*d+time*1.35);
          float fade=(1.-smoothstep(.1,2.42,d))*(1.-smoothstep(.5,1.13+.23*d,abs(p.x)));
          gl_FragColor=vec4(.34,.83,.77,.23*strength*fade*crest*broken);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    });
    const ripples=new T.Mesh(new T.PlaneGeometry(3.6,2.5),draw);
    ripples.rotation.x=-Math.PI/2;ripples.position.z=1.25;ripples.renderOrder=1;
    ripples.visible=false;wall.add(ripples);
    yield;for(const r of W.rails){
      if(r.topAt)continue;
      const deck=d.summitLayout?.wide&&d.summitLayout.combatDeck;
      const south=deck&&r.kind==='wardenRail'&&r.w>r.d&&r.x-O+r.w/2>deck[0]&&
        Math.abs(r.z-deck[3]+r.d/2)<.01;
      const dest=south?group(live):exactSummitRail(r,d.orange.summit,O)?summitFurniture:g;
      const n=Math.ceil(Math.max(r.w,r.d)/3);
      for(const h of [0,.65])box(dest,h?navy:amber,r.x-O,r.h-h,r.z,r.w,.12,r.d);
      for(let i=0;i<=n;i++)rod(dest,navy,r.x-O+(i/n-.5)*r.w,r.h-.54,r.z+(i/n-.5)*r.d,.065,1.08);
      if(south){bake(dest);southRails.push({rail:r,mesh:dest})}
    }
    if(W.bay){
      loadingBay(live,W.bay);
    }else{
      const mark=group(g,W.board.x-O,BANKH+.035,W.board.z);mark.rotation.y=W.yaw;
      box(mark,blue,0,0,.7,5.5,.05,6.5);
    }
    // Striped dismount.
    box(g,amber,-17.35,W.land.y+.03,W.land.z,1.15,.06,10);
    for(let i=-4;i<=4;i++)box(g,navy,-17.35,W.land.y+.08,W.land.z+i,.9,.04,.3).rotation.y=.3;
    // Summit station
    yield;const S=d.orange.summit;
    yield;for(const f of d.summitLayout?[]:[S.f1,S.f2]){
      for(let j=0;j<22;j++){
        const x=-30.5+9.5*(j+.5)/22,y=f.topAt(O+x);
        box(summitFurniture,0xdce7e9,x,y-.09,f.z,.44,.18,3.2);
        box(summitFurniture,0x60859e,x,y-.22,f.z,.42,.2,3.12);
      }
      for(const side of [-1,1]){
        const z=f.z+side*1.58;
        for(const h of [-.32,.58,1.08])box(summitFurniture,h>1?amber:0x48779a,-25.75,f.h-3.665+h,z,Math.hypot(9.5,7.33),h<0?.42:.1,.12).rotation.z=f.dir*Math.atan2(7.33,9.5);
        for(let j=0;j<=10;j++){
          const x=-30.5+.95*j;box(summitFurniture,navy,x,f.topAt(O+x)+.48,z,.09,1.25,.09);
        }
      }
    }
    yield;const wheelCoreBake=bake(wheelCore,'Original east and back retaining walls');
    yield* dressWheelPlaza(live,W,S,O,pavers,summitFurniture,d,wheelCore,wheelCoreBake,nursery);

    yield;const boardingBake=bake(summitFurniture);
    const matchDeck=(b,x,h,z,w,d)=>Math.abs(b.x-O-x)<.001&&Math.abs(b.h-h)<1e-5&&b.z===z&&b.w===w&&b.d===d;
    if(matchDeck(S.land,-19.1,33.23,-95,3.8,9.2)&&matchDeck(S.deck,-34.25,40.56,-100.7,7.5,8.6)&&
       matchDeck(S.f1,-25.75,33.23,-92,9.5,3.2)&&matchDeck(S.f2,-25.75,40.56,-98,9.5,3.2)&&
       S.f1.dir===1&&S.f2.dir===-1&&W.rails.filter(r=>exactSummitRail(r,S,O)).length===8)
      parkAsset('SummitBoardingHardware',kit=>{
        const m=kit.getObjectByName('SummitBoardingHardware');
        if(!m?.isMesh||!m.geometry.attributes.color||m.userData.flightTreads!==44||
           m.userData.midDeck!==33.23||m.userData.upperDeck!==40.56)return;
        kit.updateMatrixWorld(true);
        const b=new T.Box3().setFromObject(kit);
        if(b.min.x< -38.12||b.max.x> -17.08||b.max.y>41.735||b.min.y<25.28||
           b.min.z< -105.16||b.max.z> -90.28)return;
        kit.name='Summit · formed boarding stair and deck kit';
        m.receiveShadow=m.castShadow=true;
        live.add(kit);retireBakedFallback(summitFurniture,boardingBake);
      },'summit-board-a1');
    // Sun Wheel: offset east of the gap axis and turned (Joel: no dead-centre wheel facing the gap), on the far bank.
    yield;const wg=group(live,W.x,0,W.z);wg.rotation.y=W.yaw;wg.name='Sun Wheel camera cutaway assembly';
    yield;const updateRide=yield* sunRide(wg,W,BANKH,[tomato,amber,blue]);
    return (t,filmAge)=>{
      const q=H.q,w=Math.min(1,q*1.6);
      updateWorks(t);
      ripples.visible=q>.01;draw.uniforms.time.value=t;draw.uniforms.strength.value=w;
      ripples.position.y=CN.river.surface-I.y+.012;
      // Coast to the true parked angle during the existing shutdown.
      const left=Math.max(0,29.3-filmAge);
      const angle=filmAge?-.31*(left<2?left*left/4:left-1):W.angle;
      updateRide(angle);
    };
  })();
  yield;shade.build();
  // Only the Wave Pool end of the cut wall. Its horizontal caps and the
  // collision polygon stay where they are. The middle rings fold behind
  // the new outcrop. Without valid art the full original shape stays up.
  function seatWest(){
    if(!westCore||!shellBake)return false;
    const p=shellBake.geometry.attributes.position,src=westCore.geometry.attributes.position;
    const start=p.count-src.count;
    if(start<0)return false;
    const edits=[];
    for(let k=0;k<src.count;k++){
      const i=start+k,x=p.getX(i),y=p.getY(i),z=p.getZ(i);
      if(Math.abs(x-src.getX(k))>.0001||Math.abs(z+src.getY(k))>.0001||
         Math.abs(y-src.getZ(k)-westCore.position.y)>.0001)return false;
      if(z<=-27.1||y<-.7||y>14.2)continue;
      const u=(z+27.1)/5.1;
      edits.push([i,x+u*(x<34?.82:.42),z-4.62*u]);
    }
    if(!edits.length)return false;
    const certified=shellBoundsCurrent()&&edits.every(([i,x,z])=>shellInterior(p.getX(i),p.getY(i),p.getZ(i))&&shellInterior(Math.fround(x),p.getY(i),Math.fround(z)));
    for(const [i,x,z] of edits){p.setX(i,x);p.setZ(i,z)}
    // Only this vertex range changes. Retain the original GPU buffer.
    p.addUpdateRange(edits[0][0]*3,(edits[edits.length-1][0]-edits[0][0]+1)*3);
    p.needsUpdate=true;
    if(certified)shellBounds.version=p.version;else shellBounds=null;
    shellWestSeated=true;refreshShellCells();
    return true;
  }
  yield;nursery.install();
  yield;if(westCore)g.add(westCore); // Keep the guarded span last in the batch.
  yield;const shellBake=yield* shellBakeSteps(g,'Basin Plaza rock banking and wave toes');
  // The solid east wall core (x 33) stands behind the two east pipes. Set its hidden front back around their bores,
  // before the shell's bounds and cells are taken. It stays closed, and the shell keeps its exact counts.
  yield;if(shellBake){const {canopy,works}=outletFaces(d.feed);recessOutletCore(shellBake.geometry,[canopy,works])}
  yield;let shellCells=null,shellGeneration=0,shellBounds=null;
  let shellWestSeated=false,shellRailSeated=false,shellPackRequested=false;
  // The initial non-indexed cell partition visits every vertex exactly.
  // Its union is therefore the exact Box3 used by Three's sphere algorithm.
  // Retain it with the position version and original sphere, not any later
  // partial index coverage. An index-only trim does not change Three's
  // whole-position bounds. A certified interior edit cannot change an
  // extreme coordinate or the farthest vertex, so its exact sphere is unchanged.
  function certifyShellBounds(){
    const geo=shellBake?.geometry,p=geo?.attributes.position,r=geo?.boundingSphere;
    if(!geo||!p||geo.index||!r||geo.morphAttributes.position?.length||
       !shellCells||shellCells.userData.spatialTriangles*3!==p.count)return;
    const box=new T.Box3();
    for(const m of shellCells.children){
      if(m.geometry.attributes.position!==p||!m.geometry.boundingBox)return;
      box.union(m.geometry.boundingBox);
    }
    if(!box.getCenter(new T.Vector3()).equals(r.center)||!Number.isFinite(r.radius)||r.radius<=.02)return;
    shellBounds={geo,p,version:p.version,box,sphere:r.clone(),limit:(r.radius-.01)**2};
  }
  function shellBoundsCurrent(){
    const b=shellBounds,g=shellBake?.geometry,r=g?.boundingSphere;
    return !!b&&g===b.geo&&g.attributes.position===b.p&&b.p.version===b.version&&
      !g.morphAttributes.position?.length&&!!r&&r.center.equals(b.sphere.center)&&r.radius===b.sphere.radius;
  }
  function shellInterior(x,y,z){
    const {box,sphere,limit}=shellBounds,a=box.min,b=box.max,c=sphere.center;
    if(!(x>a.x+.001&&x<b.x-.001&&y>a.y+.001&&y<b.y-.001&&z>a.z+.001&&z<b.z-.001))return false;
    const dx=x-c.x,dy=y-c.y,dz=z-c.z;return dx*dx+dy*dy+dz*dz<limit;
  }
  function retireShellCells(root){
    if(root)for(const mesh of root.children){
      // Cell geometries share the original attributes. Release their
      // private indices, never delete the GPU buffers still used by the shell.
      for(const [name,attr] of Object.entries(mesh.geometry.attributes))
        if(shellBake.geometry.attributes[name]===attr)mesh.geometry.deleteAttribute(name);
    }
    retireSpatialBatch(root);
  }
  function* initialShellCells(){
    retireShellCells(shellCells);shellCells=null;
    if(!shellBake)return;
    shellBake.visible=true;++shellGeneration;
    shellCells=yield* spatialBatchSteps(shellBake,'Basin sandstone cell',40);certifyShellBounds();
  }
  function refreshShellCells(){
    retireShellCells(shellCells);shellCells=null;
    if(!shellBake)return;
    shellBake.visible=true;
    const generation=++shellGeneration;
    // The shell has just been fitted to newly installed art. Keep its
    // updated whole draw as fallback; do not rebuild the spatial index on
    // the asset-install frame (RailEnd and WestOutcrop stalled on iPhone).
    const geometry=shellBake.geometry;
    if(!shellBoundsCurrent())geometry.computeBoundingSphere();
    const current=()=>generation===shellGeneration&&geometry===shellBake.geometry&&shellBake.parent===g;
    void shellSpatialBatch(shellBake,'Basin sandstone cell',40,current).then(root=>{
      if(!root)return;
      if(!current()){retireShellCells(root);return}
      g.add(root);shellCells=root;shellBake.visible=false;
      if(shellWestSeated&&shellRailSeated&&!shellPackRequested){shellPackRequested=true;indexSettledShell(shellBake,root)}
    }).catch(error=>{globalThis.__assetTrace?.failures.push({name:'Basin shell cells',error:String(error).slice(0,120)});console.warn('Keeping whole basin shell',error)});
  }
  yield;if(shellBake){yield;shellBake.userData.fixedSun=true;yield;gapFinish.bedBake(shellBake.material);yield;summitLighting.underpass(shellBake.material);
    mineSocket(shellBake,d.mine,palette.meadow);
    yield;yield* initialShellCells()}
  // The existing sign solids retain their exact common-shell finish, but
  // are a separate colour draw so only the obstructing header can fade.
  yield;const entryHeader=live.getObjectByName('Splash Heights entrance sign fallback');
  yield;const headerMesh=entryHeader&&(yield* shellBakeSteps(entryHeader,'Splash Heights entrance header'));
  if(headerMesh&&shellBake){
    yield;headerMesh.geometry.setAttribute('ssKind',new T.BufferAttribute(new Uint8Array(headerMesh.geometry.attributes.position.count),1));
    yield;headerMesh.material.dispose();headerMesh.material=shellBake.material;headerMesh.userData.fixedSun=true;
    headerMesh.name='Splash Heights entrance sign solid';
    // The independent static header preserves exact vertices, shadow and camera clip.
    if(headerMesh.geometry.attributes.position.count===15120)indexStaticStone(headerMesh);
  }
  yield;const transferWall=bake(transferSlab,'Crawler corridor static end wall');
  yield;if(transferWall&&shellBake){
    yield;transferWall.name='Crawler corridor static end wall';
    yield;transferWall.geometry.setAttribute('ssKind',new T.BufferAttribute(new Uint8Array(transferWall.geometry.attributes.position.count),1));
    yield;transferWall.material.dispose();yield;transferWall.material=shellBake.material;
    yield;transferWall.userData.fixedSun=true;
  }
  // Only the first bay and south end of the old west Macro3 buttress.
  // Keep the full rock if either the legacy shape or the carving changes.
  yield;const endWall=d.platforms.find(b=>b.kind==='wall'&&b.x-O===-36&&b.z===-91.65&&
      b.w===6&&b.d===54.7&&b.h===30&&b.thickness===38);
  yield;yield* (function*(){if(endWall&&shellBake)parkAsset('RailEnd',kit=>{
    const m=kit.getObjectByName('RailEnd'),wave=live.getObjectByName('Wave Pool sandstone reveal');
    if(!wave?.material?.map||!m?.isMesh||m.userData.cutFaces!==60||
       !m.geometry.attributes.color||!m.geometry.attributes.uv||m.geometry.index?.count!==14994)return;
    kit.updateMatrixWorld(true);
    if(!m.matrixWorld.equals(new T.Matrix4()))return;
    const old=shellBake.geometry,p=old.attributes.position;
    if(old.index||old.groups.length)return;
    const cut=[];
    // Every candidate lies inside cell (-1,-2). Reuse its exact original
    // triangle list when available, with a complete scan as fallback.
    const cell=shellCells?.children.find(o=>o.userData.spatialCell==='-1,-2');
    const subset=cell?.geometry.attributes.position===p?cell.geometry.index:null;
    for(let t=0;t<(subset?.count??p.count);t+=3){
      const i=subset?subset.getX(t):t;
      if(p.getZ(i)>-64.29||p.getZ(i)<-69.78||p.getX(i)>-32.99||p.getX(i)<-39.01)continue;
      let end=true,side=true;
      for(let k=i;k<i+3;k++){
        const x=p.getX(k),y=p.getY(k),z=p.getZ(k);
        if(y<8.42||y>25.55||x< -39.01||x> -32.99){end=side=false;break}
        const outer=Math.abs(z+64.3)<.001;
        end&&=outer;
        side&&=x>=-34.04&&(outer||Math.abs(z+69.77)<.001);
      }
      if(end||side)cut.push(i);
    }
    if(cut.length!==60)return;
    // Continue the west terrace's atlas coordinates around the corner.
    const {position:q,uv}=m.geometry.attributes,rim=d.recess.rim;
    let run=0;
    for(let i=0;i<15;i++)run+=Math.hypot(rim[i][0]-rim[i+1][0],rim[i][1]-rim[i+1][1])*(i===0?.36:i===14?.645:1);
    const height=d.pools.wave.waterfall.top-d.wave.surface+.08;
    for(let i=0;i<q.count;i++){
      const x=q.getX(i),y=q.getY(i),z=q.getZ(i),s=(uv.getX(i)-.5)*12;
      if(x> -32.999||x< -39.001||z< -69.771||z> -64.299||y<8.42||y>25.55)return;
      const v=((y-9.44)/height+.16)%2;
      uv.setXY(i,.71+(34.2+3.7-s+.045*(y-9.44))/run,.25+.75*(v<1?v:2-v));
    }
    // Preserve the same triangle order and all the vertex attributes.
    // Exclude the sixty removed faces by index instead of copying every
    // giant vertex buffer and then re-uploading the surviving geometry.
    const kept=new Uint32Array(p.count-3*cut.length);
    let at=0,from=0;
    for(const stop of [...cut,p.count]){
      for(let i=from;i<stop;i++)kept[at++]=i;
      from=stop+3;
    }
    if(at!==kept.length)return;
    m.material=wave.material;m.receiveShadow=m.castShadow=true;
    old.setIndex(new T.BufferAttribute(kept,1));shellRailSeated=true;refreshShellCells();
    live.add(kit);
  },'0.586.0-dev');})();
  // The arena's timber gate moves with its collision.
  yield;const yardGate=d.tutorial?tutorialGateView(group(live),d.tutorial.gate):null;
  // Gatehouse returns and trim along the ticket walk. One static mesh in the shell's own material.
  yield;if(d.tutorial&&shellBake)ticketForecourt(live,d,shellBake.material);
  yield;let tutorialHints=null,millView=null;
  // Standalone training boards: paint once per actual input-family/layout
  // change, rather than allocating canvases or text per frame.
  // Lesson art remains a separate canvas and material. The rounded shell
  // has the same immutable local geometry for all boards of each size.
  const trainingFrames=new Map(),lessonFaces=[];
  let lessonSigns=null;
  function trainingBoard(parent,x,z,yaw,title,width=4.2,wallMount=false,floor=8){
    const g=group(parent,x,floor-8,z);g.rotation.y=yaw;
    const mill=floor!==8,h=mill?width*.55:wallMount?2.2:2.3;
    const lift=title==='HOVER'?.54:0;
    const top=mill?9.41+lift+h/2:wallMount?9.95:9.41+h/2;
    if(!wallMount)for(const side of [-1,1])box(g,0x185370,side*(width/2-.30),9.12+lift/2,0,.13,2.24+lift,.16);
    const frameKey=width+':'+h,frame=trainingFrames.get(frameKey);
    if(frame)part(g,frame,0x185370,0,top,0);
    else trainingFrames.set(frameKey,box(g,0x185370,0,top,0,width,h,.17,.06).geometry);
    // Match the canvas to the panel so the figures are never stretched.
    const image=document.createElement('canvas');image.width=896;image.height=Math.round(896*(h-.18)/(width-.18));
    const ctx=image.getContext('2d'),map=new T.CanvasTexture(image);
    map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    const panel=part(g,new T.PlaneGeometry(width-.18,h-.18),new T.MeshBasicMaterial({map}),0,top,.105);
    panel.castShadow=false;panel.receiveShadow=false;
    // Only the freestanding boards. The inward-facing podium signs can
    // turn toward the eye during the same hub sweep.
    if(!wallMount){
      const geo=panel.geometry;
      lessonFaces.push({panel,geo,position:geo.attributes.position,index:geo.index,material:panel.material});
    }
    if(mill)bake(g);
    return names=>{
      paintTutorialSign(ctx,image.width,image.height,title,names);
      map.needsUpdate=true;
    };
  }
  yield;yield* (function*(){if(d.tutorial){
    yield;millView=yield* trainingMill(live,d.tutorial,O,baked);
    yield;const dated=group(live),navy=0x185370,mint=0x24b6ac;
    yield;for(const b of d.tutorial.yardBeds){
      yield;const x=b.x-O,{z,w,d:depth,h,kind,thickness}=b;
      yield;if(b===d.tutorial.arena||kind==='tutorialTier'||kind==='tutorialArcade'||kind==='tutorialGate')continue;
      yield;const wall=kind==='tutorialWall';
      yield;box(dated,wall?0xd1b08a:0xffe1ad,x,h-thickness/2,z,w,thickness,depth);
      yield;if(wall){
        yield;for(const [y,t,c] of [[8.6,1.2,navy],[9.4,.24,mint],[13,.28,0xf1d8ae],[20,.3,0xf1d8ae]])
          box(dated,c,x,y,z,w+.04,t,depth+.04);
      }else{
        for(const side of [-1,1])box(dated,mint,x,8.01,z+side*(depth/2-.44),w,.02,.18);
      }
    }
    yield;for(const [color,shape] of bowlShell(d.tutorial.bowl))part(dated,shape,color);
    yield;const signs=group(live);yield;signs.name='Tutorial lesson signs';
    yield;const east=Math.PI/2;
    // Flat boards on the curved podium, each square to the middle of the floor.
    yield;const {bowl}=d.tutorial,podium=k=>{
      const a=k*bowl.pitch;
      return [...bowl.world(bowl.x+15.62*Math.cos(a),bowl.z+15.62*Math.sin(a)),Math.atan2(Math.sin(a),-Math.cos(a))];
    };
    yield;const boards=[
      // Permanent instruction boards are part of the architecture. Normal
      // frustum and back-face culling still apply, not player-position gates.
      trainingBoard(signs,75.6,162.75,east+.39,'JUMP',4.6,false,-1.2),
      trainingBoard(signs,66.1,156.51,east-.39,'DOUBLE JUMP',4.6,false,-.9),
      trainingBoard(signs,52.6,157.45,east-.46,'HOVER',4.25,false,.65),
      trainingBoard(signs,34.9,164.4,.18,'SPRINT / DASH',5.2,false,.1),
      trainingBoard(signs,19.83,165.23,0,'WALL JUMP',5.2,true,.1),
      // Keep the shutter and grille mounts flush, clear of the centreline.
      trainingBoard(signs,-4.32,161.97,0,'SLIDE',4.4,true,6.7),
      trainingBoard(signs,3.65,152.39,0,'DIVE',4.45,true,6.7),
      trainingBoard(signs,-3.35,145.44,.21,'SWIM OUT',4.3,false,6.7),
      trainingBoard(signs,3.45,124,-.20,'ATTACK',4.4,false,8),
      // Optional combat techniques on the yard wall, not an obstacle or a
      // progression requirement. The two dives face the others across the floor.
      trainingBoard(signs,...podium(-10),'LONG SPIN',5.4,true),
      trainingBoard(signs,...podium(-8),'CORKSCREW',5.4,true),
      trainingBoard(signs,...podium(-6),'SLIDE ATTACK',5.4,true),
      trainingBoard(signs,...podium(-4),'CROUCH JUMP',5.4,true),
      trainingBoard(signs,...podium(8),'DIVE BOUNCE',5.4,true),
      trainingBoard(signs,...podium(10),'GROUND POUND',5.4,true)
    ];
    yield;let signKey='';yield;tutorialHints=names=>{
      if(!names||signKey===names.key)return;
      signKey=names.key;for(const paint of boards)paint(names);
    };
    yield;tutorialHints({key:'default',jump:'SPACE',spin:'MOUSE:0 / F',dive:'CTRL',dash:'SHIFT'});
    yield;lessonSigns=stationaryRoot(signs);
    yield;dated.name='Tutorial bowl fallback';
    yield;const legacyDepth=bake(dated);
    yield;installYardArt=asset=>{
      live.add(asset);
      // Reuse the cheap, matching baked depth silhouette. The authored color
      // meshes don't run another sun pass and the original geometry only draws depth.
      if(legacyDepth){
        const g=legacyDepth.geometry,size=g.attributes.position.count;
        legacyDepth.material=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false});
        legacyDepth.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});
        g.setDrawRange(0,-1);
        legacyDepth.onBeforeShadow=()=>g.setDrawRange(0,size);
        legacyDepth.onAfterShadow=()=>g.setDrawRange(0,-1);
      }else dated.visible=false;
    };
  }})();
  // Gap water.
  yield;const water=benchTag(part(live,new T.BoxGeometry(1,1,1),new T.MeshPhongMaterial({color:0x2fb7d6,transparent:true,opacity:.72,shininess:80}),
    d.water.x-O,0,d.water.z),'basin');
  yield;water.scale.set(d.water.w-.04,1,d.water.d-.04);yield;water.castShadow=false;
  // Palm outlet recess: one water box reaches back to the set-back face (no internal seam). The extra width beside the
  // recess lies inside the rocky returns and under the plaza, where it is never seen.
  yield;{yield;const R=d.feed.recess,x1=d.water.x-O+d.water.w/2-.02,x0=R.x+.02;yield;water.position.x=(x0+x1)/2;yield;water.scale.x=x1-x0}
  yield;const splashPadView=hubSplashView(live,d,finishAsset);
  // Only swap the visible background cast during the evacuation cut.
  yield;const ambient=benchTag(group(scene,O,0,0),'crowd');
  yield;const merchants=shopkeepers(live,d,warmArt),upperDoors=storeDoors(live,d);
  yield;const guests=plazaGuests(ambient,P,d.evac),crew=staffCrew(live,d);
  yield;const villageCast=villageGuests(ambient,d.tutorial?.village);
  yield;const visitors=[...guests.far,...crew.far,...villageCast.far];
  for(const e of visitors)d.crowd?.contact?.register(e);
  yield;const crowd=crowdView(ambient,d,visitors,scene.children.find(o=>o.isDirectionalLight&&o.castShadow)?.shadow.camera,setRingSize);
  // Opening flyby. This guest is a visual extra, never an occupant of
  // the playable ride. Follow its actual final bend and launch vector.
  yield;const cast=openingCast();
  yield;const extra=guest(live,0xffcc18,true,undefined,true,{freeLegs:true,cast});
  yield;extra.root.name="Opening rider";
  yield;extra.root.visible=false;
  yield;const lip=d.orange.next.path(1);
  // Cinematic extras never join the playable patrols or the guest simulation.
  // Their hidden hierarchies are not submitted, so do not keep traversing
  // hundreds of already-created cutscene joints during ordinary play.
  // Explicit world queries still use the original updateWorldMatrix method.
  function sleepOpeningExtra(root){root.updateMatrixWorld=function(force){if(this.visible)T.Group.prototype.updateMatrixWorld.call(this,force)};return root}
  yield;sleepOpeningExtra(extra.root);
  yield;const rush=sleepOpeningExtra(group(live)),escape=sleepOpeningExtra(group(live));rush.name='Opening entrance enemy rush';escape.name='Opening scripted evacuation';
  // Reverse-angle set dressing, clear of both files of runners.
  yield;const pass=group(live),facet=new T.DodecahedronGeometry(1);
  yield;for(const side of [-1,1])for(let i=0;i<7;i++){
    const z=51+5*i,x=side*(7.35+.22*Math.sin(i));
    for(let j=0;j<4;j++){
      const rock=part(pass,facet,[0xbd8660,0xdca374,0xb77b55,0xd49a66][(i+j)%4],x,P+1+j*2.6,z);
      rock.scale.set(1.65+.35*Math.cos(i+j),2.23,4.3);
      rock.rotation.y=.14*Math.sin(j+i);
    }
    for(let j=0;j<3;j++){
      const leaves=part(pass,facet,[0x397c46,0x74a832,0x96c842][j],x-side*1.47,P+6.8+j*.56,z+j);
      leaves.scale.set(1.24,1.57,2.2);
    }
  }
  yield;bake(pass);
  yield;let runners,panic,pursuit,storeCast,hallCast,fountainPatrol,gapPatrol;
  yield;const waterPanic=sleepOpeningExtra(group(live));yield;waterPanic.name="Opening hub enemy groups";
  // Local plaza positions and reaction delays. Curve around the fountain
  // before heading for the counters. Only Swim Supplies has a walk-in door.
  function scatter(){
    const colors=masks;
    return [[-18,23,.24],[-14.6,21.6,.43],[-8,18,.13],[-21,15,.54],[-18,13,.16],[-15.6,10.4,.37]]
      .map(([x,z,wait],i)=>{
        const b=guest(escape,colors[i],false,undefined,true,{cast});
        b.root.name='Evacuation guest '+i;
        const mark=doorMark(i),shop=d.shop.row[mark.shop];
        const h=shop.angle+mark.h,cs=Math.cos(shop.angle),sn=Math.sin(shop.angle);
        const endX=shop.x+cs*mark.u+sn*mark.v,endZ=shop.z-sn*mark.u+cs*mark.v;
        const lead=i<3?7:12;
        return {...b,x,z,wait,endX,endZ,mx:endX-lead*Math.sin(h),mz:endZ-lead*Math.cos(h)};
      });
  }
  function openingCrowd(shot){
    const a=shot?.playing?shot.age:0;
    pass.visible=a>=6.6&&a<10.98;
    rush.visible=a>=8.46&&a<10.98;
    escape.visible=a>=10.98&&a<14.8;
    // This reverse-angle enemy-rush cut looks past Joelbot into the entrance.
    // Switch off the unscripted park extras on the edit, not mid-shot.
    // The rush and evacuation doubles remain independent in the live group.
    ambient.visible=a<8.46;
    waterPanic.visible=a>=27.34&&a<30.98;
    if(waterPanic.visible){
      fountainPatrol??=['basic','spring','armour','helmet','flyer','basic'].map(k=>patrol(waterPanic,k,false,'splash'));
      const b=d.fountain,f=a-27.34;
      gapPatrol??=['spring','flyer','helmet','basic','armour','basic','spring'].map(k=>patrol(waterPanic,k,false,'splash'));
      const marks=[[-9.8,-13.3,1.22,.71],[-3.8,-19.4,-.84,.64],[6.2,-14.0,1.02,-.38],
        [11.3,-20.4,-.91,.52],[-9.6,-24.9,1.07,-.20],[3.8,-30,.79,1.34],[12.7,-33,-.79,.18]];
      gapPatrol.forEach((pose,i)=>{
        const [x,z,dx,dz]=marks[i],u=(.78+i%3*.19)*f;
        pose({x:x+dx*u,z:z+dz*u+.44*Math.sin(u*.61+i),y:b.h-.8,
          heading:Math.atan2(dx,dz+.27*Math.cos(u*.61+i)),travel:u*Math.hypot(dx,dz)+i*.61,stun:0,generation:1},a);
      });
      fountainPatrol.forEach((pose,i)=>{
        const q=fountainActorMark(i,f);
        pose({x:b.x-O+q.x,y:b.h-.8+(i===4?.55+.09*Math.sin(f*3):0),z:b.z+q.z,
          heading:q.yaw,travel:q.travel,stun:0,generation:1},a);
      });
    }
    if(rush.visible){
      runners??=Array.from({length:28},(_,i)=>{
        const k=['basic','spring','helmet','flyer','armour','basic','spring','helmet','flyer','basic','armour','spring'][i%12];
        return patrol(rush,k,false,'splash');
      });
      runners.forEach((pose,i)=>{
        const side=i%2?1:-1,row=i>>1,t=a-8.46,rate=9.2+i%5*.46,travel=(t+.19)*rate;
        // Front pairs remain staggered through the existing sound marks;
        // long ranks behind them are still coming when the edit cuts.
        const dz=10.5+row*3.07+i%2*.96-travel;
        const widen=smooth((4.25-dz)/5.2);
        // Lead units round the rock shoulders as the shot cuts in, rather
        // than already travelling in the open apron. The deep queues stay
        // inside the corridor and pour out either side of Joelbot.
        const peel=(row<2?2.55:1.06)*smooth((dz-(row<2?6.8:8.5))/2.75);
        const x=side*(1.64+row%3*.62+.92*widen+peel);
        const turnIn=peel*(row<2?1:.42)*(1-smooth((dz-9.1)/2.70));
        const heading=Math.PI+side*Math.atan2(turnIn-.31*4*widen*(1-widen),1);
        pose({x,y:P,z:player.z+dz,heading,travel,stun:0,generation:1},a);
      });
    }
    if(escape.visible){
      panic??=scatter();
      const t=a-11.4;
      pursuit??=chaseKinds.map(k=>patrol(escape,k,false,'splash'));
      pursuit.forEach((pose,i)=>{
        const q=chaseMark(d,i,a);
        pose({x:q.x,y:P,z:q.z,heading:q.yaw,travel:q.travel,stun:0,generation:1},a);
      });
      panic.forEach(({root,head,legs,arms,x,z,wait,endX,endZ,mx,mz},i)=>{
        root.visible=a<12.68;
        if(!root.visible)return;
        const pre=.90,dt=t+pre-wait,speed=smooth(dt/.67);
        const raw=u=>u<.67? .67*(u/.67)**3*(1-.5*u/.67):u-.335;
        const u=Math.min(1,raw(dt)/raw(3.4+pre-wait)),v=1-u;
        const phase=dt*(17+i*.58)+i,shock=Math.max(0,Math.min(1,(t-wait+.1)*7));
        const facing=Math.atan2(v*(mx-x)+u*(endX-mx),v*(mz-z)+u*(endZ-mz));
        const idle=2.55+i*.19;
        root.position.set(v*v*x+2*v*u*mx+u*u*endX,P+.095*Math.abs(Math.sin(phase))*speed,
          v*v*z+2*v*u*mz+u*u*endZ);
        const trip=i===2?smooth((t-.15)/.13)*(1-smooth((t-.30)/.28)):0;
        root.position.y-=.105*trip;
        root.rotation.x=.24*trip;
        root.rotation.z=-.21*trip;
        root.rotation.y=idle+Math.atan2(Math.sin(facing-idle),Math.cos(facing-idle))*speed;
        head.rotation.y=-.69*(1-speed);head.rotation.x=-.31*shock+.19*speed;
        for(let j=0;j<2;j++){
          legs[j].rotation.x=(j?1:-1)*Math.sin(phase)*speed;
          arms[j].rotation.z=(j?1:-1)*(.19+shock*1.98-speed*1.46);
          arms[j].rotation.x=-legs[j].rotation.x;
        }
      });
    }
  }
  function openingRider(){
    openingCrowd(d.opening);
    const shot=d.opening;
    extra.root.visible=!!shot?.playing&&shot.age<6.6&&!shot.montage;
    if(!extra.root.visible)return;
    // The wall masks this rider from 1.50 s until the lip comes into view.
    // Blend the two clocks entirely behind it, leaving the first glimpse
    // and camera untouched. The slower clock carries through the whole arc.
    const age=shot.age,launch=2.31;
    const t=T.MathUtils.lerp(age-2.7,(age-launch)*.59,T.MathUtils.smoothstep(age,1.54,2.12));
    const leg=d.orange.next,L=d.orange.launch;
    const pos=t<0?leg.path(1+t*18.4/leg.length):lip;
    const air=Math.max(0,t);
    // Hero-size cartoon rider only; raise its bigger boots through the
    // cradle and ease to the full 2x silhouette as it clears the lip.
    extra.root.scale.setScalar(1.5);
    extra.root.position.set(pos.x-O+air*L.vx,pos.y+.235+air*(L.vy-10.5*air),pos.z+air*L.vz);
    extra.root.rotation.set(-.16-air*.52,pos.face,-.3*pos.bank,'YXZ');
    // Turn back to the entrance and wave one glove against the sky.
    const beat=age-launch;
    // Clear the lip before the boots swing down. Offset the kicks and
    // splay the legs so the alternating silhouettes read head-on.
    const loose=T.MathUtils.smoothstep(beat,.015,.15);
    const kick=beat*5.5*Math.PI;
    for(let i=0;i<2;i++){
      const side=i?1:-1,hip=extra.legs[i];
      hip.rotation.set(loose*(1.38+side*.91*Math.sin(kick)),0,
        loose*(side*.46+.27*Math.cos(kick)), 'ZXY');
      hip.scale.z=1+.29*loose;
    }
    const greet=T.MathUtils.smoothstep(beat,-.055,.09);
    const lift=2.28+.2*Math.sin(t*10);
    extra.head.rotation.y=.54*greet;
    extra.body.rotation.y=.34*greet;
    extra.arms[0].rotation.z=-lift+1.42*greet;
    const hand=extra.arms[1];
    hand.rotation.z=T.MathUtils.lerp(lift,2.37+.51*Math.sin((beat-.065)*Math.PI*7),greet);
    hand.scale.set(1+.18*greet,1+.62*greet,1+.18*greet);
  }
  // Conservative visibility: a cone round the camera axis covering the full frustum diagonal plus 12 degrees, against
  // each part's bounding sphere grown by 2 m. Anything near the edge, behind-close or ambiguous counts as visible.
  yield;const coneAxis=new T.Vector3(),coneTo=new T.Vector3(),coneBall=new T.Sphere();
  function mayShow(camera,object,sphere){
    object.updateWorldMatrix(true,false);coneBall.copy(sphere).applyMatrix4(object.matrixWorld);
    coneTo.copy(coneBall.center).sub(camera.position);
    const dist=coneTo.length(),r=coneBall.radius+2;
    if(dist<=r)return true;
    const tanV=Math.tan(camera.fov*Math.PI/360),half=Math.atan(tanV*Math.hypot(1,camera.aspect))+.21;
    const ang=Math.acos(Math.max(-1,Math.min(1,coneAxis.dot(coneTo)/dist)));
    return ang-Math.asin(r/dist)<half;
  }
  yield;const montage=openingMontage(live,d,court.splash,player);
  yield;const waveShown={surface:true,fall:true};
  // A narrow line from the moving camera to either fighter can run
  // through a canopy or a stall. Fade just the obstructing mesh.
  // BEGIN PRIVATE TRIM — omit block and all three private files from public builds.
  yield;if(['127.0.0.1','localhost','192.168.68.75'].includes(location.hostname)&&
     new URLSearchParams(location.search).get('makers')!=='off'){
    yield;import('./private-trim.js?v=0.1413.0-dev')
      .then(m=>m.mount({live,g,liftPad,car,shop:d.shop,fightProps,supply,reel:d.reel,intake:H.grates[0],origin:O}))
      .catch(e=>console.warn('Optional local trim unavailable',e));
  }
  // END PRIVATE TRIM
  function clearFightView(camera,s){
    const b=d.bruiser,active=b?.pending&&!s.free;
    const ex=camera.position.x-O,ey=camera.position.y,ez=camera.position.z;
    for(const q of fightProps){
      if(!q.prop||(!active&&!q.fade))continue;
      const covers=(x,y,z,ux,uz)=>{
        const dx=x-ex,dz=z-ez,L=dx*dx+dz*dz;
        const t=Math.max(0,Math.min(1,((ux-ex)*dx+(uz-ez)*dz)/(L||1)));
        const h=ey+(y-ey)*t-P;
        return h>q.base&&h<q.top&&(ex+dx*t-ux)**2+(ez+dz*t-uz)**2<(q.radius??2.26)**2;
      };
      const blocks=(x,z)=>covers(player.x-O,player.y+1,player.z,x,z)||covers(b.x,b.y+1.38,b.z,x,z);
      const hide=active&&(blocks(q.ux,q.uz)||q.other&&blocks(...q.other));
      if(!hide&&!q.fade)continue;
      if(!q.panes){
        q.panes=[];
        q.prop.traverse(m=>{
          if(!m.isMesh)return;
          const own=src=>{
            const a=src.clone();a.transparent=true;a.depthWrite=false;a.forceSinglePass=true;
            q.panes.push([a,src]);return a;
          };
          const src=m.material;
          m.userData.canopy={src,faded:Array.isArray(src)?src.map(own):own(src)};
        });
      }
      const before=q.fade;
      q.fade=hide?Math.min(1,q.fade+s.elapsed*15):Math.max(0,q.fade-s.elapsed*5);
      if(!!before!==!!q.fade)q.prop.traverse(m=>{
        const c=m.userData.canopy;if(c)m.material=q.fade?c.faded:c.src;
      });
      for(const [a,src] of q.panes)a.opacity=src.opacity*(1-.966*q.fade);
    }
  }
  function waveShow(camera){
    const B=d.pools?.wave?.waves?.viewBounds;if(!B)return null;
    camera.updateMatrixWorld();camera.getWorldDirection(coneAxis);
    waveShown.camera=camera;waveShown.surface=mayShow(camera,...B.surface);
    waveShown.fall=B.fall.some(([o,sp])=>mayShow(camera,o,sp));
    return waveShown;
  }
  yield;let pendingWave=null,pendingApproach=null,pendingVisitors=false;
  function onTutorialRoute(p){
    // The canyon also reaches this latitude, west of the bowl.
    return d.tutorial&&p.z>=d.tutorial.gate.back&&p.x>=d.origin-d.tutorial.bowl.back;
  }
  function presentVisitors(s,eye){
    const enabled=!globalThis.__benchOff?.crowd;
    if(enabled){
      guests(s.time,eye);crew(s.time,eye);
      // The lower bays are backed. From a jump on the upper seats the
      // lens can look through the open arcade over the village roofs.
      const over=onTutorialRoute(player)&&eye.position.y>=d.tutorial.bowl.upper.sill;
      villageCast(s.time,eye,!s.admission&&!d.opening?.playing&&(s.free||player.z>125||over));
    }
    wakes.begin(s,eye);
    if(enabled)crowd(s.time,eye,s.hideSlides,wakes.guest,s.canyonCut);
    montage.wakes(wakes.guest);
  }
  function presentApproach(s,camera){
    if(!live.visible)return;
    millView?.(s,camera,player);
    // The follow camera enters the tutorial yard's preload radius on the
    // blind turn. Start its existing request at the open Works shutter.
    if(worksEntryDoor.broken&&player.y>=courtMouth.h&&player.y<worksEntryDoor.h&&
       player.x>=worksEntryDoor.x&&player.x<=courtMouth.x+courtMouth.w/2&&
       Math.abs(player.z-courtMouth.z)<=courtMouth.d/2)yardArt?.prepare();
    yardArt?.present(camera,player);
    merchants(s,camera,player);
  }
  yield;const draw=(s,camera,defer=false,hubStamp,parkMark)=>{
    pendingWave=pendingApproach=null;
    pendingVisitors=false;
    const off=globalThis.__benchOff;
    cast.sync(!!(d.active&&d.opening?.playing));
    arcadeRoot.visible=alarmSpill.visible=g.visible=live.visible=supply.visible=!!d.active;
    roofDefeat=!!(s.death&&!s.free&&d.summitAscent?.rooftop?.arrived&&!d.summitAscent.cleared);
    const summitRun=d.sliding;
    summitLighting.ride(!!(d.active&&summitRun?.orange&&summitRun.leg==='a'),summitRun?.s);
    if(d.active)arcade(s.time,camera.position,player);
    if(!d.active||(d.club.buried&&!s.free)){
      g.visible=live.visible=supply.visible=ambient.visible=false;
      spillNear=false;
      for(const lamp of alarmSpill.children)lamp.intensity=0;
      return;
    }
    // Photo Flight applies its final camera transform after this update.
    foodWater(s,camera,player);showFoodVendors(s.free||camera.position);
    entranceView(s.time,camera);
    yardGate?.();
    tutorialHints?.(s.tutorialBindings);
    if(defer)pendingApproach=s;
    else presentApproach(s,camera);
    chuteRoot.visible=slideDetails.visible=!s.hideSlides;
    openingRider();
    upperDoors(s,camera);
    palmGateway();hubStamp?.(3);
    scrubView(s,camera,player);hubStamp?.(4);
    salvageView(s,camera);hubStamp?.(5);
    clearFightView(camera,s);
    const lead=d.opening?.playing?d.opening.age:0;
    palmGateCrew(d.palmEntryGate.beat??(lead>=10.98&&lead<12.68?{mode:'approach',t:lead-12.68}:null));
    if(s.hideSlides)extra.root.visible=false;
    const cut=s.cut,age=d.opening?.playing?d.opening.age:0;
    const {pending,exit,offline}=d.evac;
    const staged=age>0&&age<21.6;
    const shelter=pending||exit>0;
    const echo=cut?.waterShot!=null;
    if(cut?.shop!=null||shelter||echo)storeCast??=refuge(live,d,cast);
    if(age>0&&age<21.6)hallCast??=shutdown(live,d,cast);
    storeCast?.(echo?4.06+cut.waterShot:cut?.shop,shelter,pending?0:3.8-exit,echo);hallCast?.(cut);
    stationView(s.time,cut?.deck,s.hideSlides);
    const wetDeck=staged||(cut?.deck!=null?cut.deck<1.32:d.slide.ready());
    gates(wetDeck,cut,staged);
    {const eye=viewCamera(camera,s.free);canopyView(eye.position,s.free?null:player);westGrove.forest.update(eye.position);under.update(eye.position);lagoonFurniture(eye.position);
      // Both tiers share one packing pass. Delay it only on the tutorial
      // route, where the final framing can put the arcade in shot.
      pendingVisitors=defer&&!s.admission&&!d.opening?.playing&&onTutorialRoute(s.free||player);
      if(!pendingVisitors)presentVisitors(s,eye)}
    splashPadView(s,camera,player);
    gateView?.(s.elapsed);tram(s.time);spillTick(s.time);galleryView?.(s.time,player);
    const level=d.water.surface;
    water.visible=level>.05;water.scale.y=Math.max(.01,level);water.position.y=level/2;

    updateStatus();
    breakerTick(s.time,camera.position);
    hubStamp?.(6);
    parkMark?.(0);
    updateGallery(s,camera.position);
    updateChannels?.();
    parkMark?.(1);
    hubStamp?.(7);
    const opened=!!d.works.shutter.broken;
    splashdown(s,camera);

    const drain=cut?.drain??(age||d.orange.ready()?0:1);
    if(!off?.slideWater){
    const openingFlow=age>0&&age<3.30;
    const feed=bays.update(s,wetDeck,!drain,age);
    animateOrange(s.time,!drain||feed.summit);
    // Last 60 metres of the plunge empty downhill toward the launch.
    animateOrangeB(s.time,drain<1,drain?Math.max(0,1-60*(1-drain)/d.orange.next.length):0);
    // Menu and photo-flight cameras may redraw scenery between full world updates.
    // Keep their original unconditional sampler; only the gameplay camera culls.
    animateOrangeKit(s.time,1-drain,cut?.outletAge,openingFlow,s.free?null:camera);
    // Supply stops at the gates. The remaining film keeps flowing
    // past the camera cut until the last splash has cleared the pool.
    const palmWet=palmWater.draining(age)||wetDeck||feed.palm;
    animateSlide(s.time,palmWet);for(const animate of sideFlumes)animate(s.time,palmWet);
    palmWater.tick(palmWet&&!s.hideSlides);
    }
    parkMark?.(2);
    fwShut(opened,d.shutterFlash||0,d.worksCue.pending,works.online,s.time,s.free||camera.position);
    hydro(s.time,age);
    const f=d.feed.spout,base=Math.max(level,0);
    // Only ordinary real gameplay while the waves are active can defer
    // the water presentation to the final camera. Warm/menu/cinematic poses
    // retain the original timing and fully refreshed mesh.
    parkMark?.(3);
    const waveTime=s?.time||0,waveCut=age&&age<23.25?{swell:1,spill:1}:cut;
    if(defer&&d.pools.wave.waves.on()&&!globalThis.__waveGPU&&!age&&!cut&&!s.free&&globalThis.__waveGate!==false){
      pendingWave={t:waveTime,cut:waveCut,off:!!off?.wave};
    }else{
      if(!off?.wave)waveView?.(waveTime,waveCut,
        age||cut||s.free||globalThis.__waveGate===false?null:waveShow(camera));
      if(!pendingVisitors)wakes.draw();
    }
    parkMark?.(4);
    {
      const t=s?.time||0,F=fountainView;
      const age=cut?.fountain??(offline?4:0);
      // Same state source and pressure curve as v0.391; fountain-kit.js applies it.
      F.update(t,age);
      if(age&&!F.drops){
        F.drops=new T.InstancedMesh(new T.SphereGeometry(.064,6,4),new T.MeshBasicMaterial({color:0xbffaff}),32);
        F.drops.position.set(FX,FY,FZ);F.drops.frustumCulled=false;
        F.matrix=new T.Matrix4();live.add(F.drops);
      }
      if(F.drops){
        let n=0;
        if(age&&age<2.1)for(let i=0;i<32;i++){
          const a=i*2.4,r=1.52+.1*(i%4),dt=age-.74-(i%9)*.081;
          const y=2.34-6*dt*dt;
          if(dt>=0&&y>.06)F.drops.setMatrixAt(n++,F.matrix.makeScale(1,1+dt,1).setPosition(r*Math.sin(a),y,r*Math.cos(a)));
        }
        F.drops.visible=!!n;F.drops.count=n;if(n)F.drops.instanceMatrix.needsUpdate=true;
      }
    }
    stream(s?.time||0,base,camera);
    updateGapPontoons();
    car.position.y=L.h;
    // Cut away the divider only as the transport camera crosses its plane.
    const pipeTime=d.works.pipe?.age||0;
    intakePartition.visible=s.free||pipeTime<.32||pipeTime>1.3;
    updateService(!!s.free,camera);
    gondolaDisplay?.(d.cell.installed);
    supply.visible=true;supplies(1,undefined,undefined,false,s);cellView(1,undefined,undefined,false,s);relayView(s);
    tickHub();
    parkMark?.(5);
    // The dry bed gives way to the rising water only when the fill starts. The spill,
    // the pipe's gush and the drifting rings follow the restored flow.
    archSpring(s.time);
    {const t=s?.time||0,full=CN.fill>=1;
     riverWater.update(t,player);dryReach.update();camera.getWorldDirection(coneAxis);updateCulverts(t,camera);
     debrisLogs.forEach((m,i)=>m.visible=!CN.debris[i].broken);
     d.spares?.boats.forEach((b,i)=>{
       let m=spareHulls[i];
       const want=!d.opening?.playing&&(!b.zone.vacated||b.zone.active(b.i)||b.mounted||b.parked);
       if(!m){if(!want)return;m=spareHulls[i]=makeHull(b)}
       // Spare tubes are independent of passenger rings and the opening shot.
       m.castShadow=m.visible=want;
       if(!m.visible)return;
       // A freed guest ring keeps its guest colour (Lazy River lane colour, Wave Pool ring colour).
       if(b.zone.vacated==='river')b.color=ringCols[b.i];else if(b.zone.vacated==="wave")b.color=d.pools.wave.waves.rings[b.i].color;
       const q=d.spares.position(b,t);
       m.position.set(q.x,q.y,q.z);
       if(b.zone.vacated==='palm')m.scale.x=m.scale.z=d.palm.ringScale(b.kid&&!b.mounted);
       fitSwimRing(m,b);
       // The slope is in park space, independent of the handle heading.
       if(b.zone.vacated==='palm')m.rotation.set(q.pitch||0,q.face,q.bank||0,'XZY');
       else m.rotation.y=q.face;
     });
     rvRings.visible=full;
     if(full){
       for(let i=0;i<rvRings.count;i++){
         // Keep colour/size indices stable. A vacancy has its own spare hull.
         if(!CN.guestShown(i)||CN.vacancies.has(i)){
           rvRings.setMatrixAt(i,ringPose.makeScale(0,0,0));continue;
         }
         const q=CN.guestAt(i,t),size=riverSizes[i];
         ringPose.makeRotationY(q.h).scale(ringAxis.set(size,1,size)).setPosition(q.x,q.y+.08,q.z);
         rvRings.setMatrixAt(i,ringPose);
       }
       rvRings.instanceMatrix.needsUpdate=true;
     }}
    westGate();
    serviceView(1,undefined,undefined,false,s);
    nookUpdate(s.time,d.service.connected,d.staff.open);
    staffGate.position.y=SF.gate.base;
    for(const line of hoistLines){
      line.position.y=(headerY+SF.gate.h)/2;
      line.scale.y=headerY-SF.gate.h;
    }
    {
      // Retract upward into the header while palm.clear eases the lane gates open; solid until it ends.
      const k=d.palm.clear.active?d.palm.clear.k:0,sg=d.staff.stairGate;
      stairGate.visible=!sg.broken&&k<1;
      stairGate.scale.y=1-k;stairGate.position.y=sg.h*k;
    }
    updateHatch();electricity();
    reedMat.emissive.setRGB(.38*d.zap,.26*d.zap,.015*d.zap);
    cabin.position.set(G.x-O,gy,G.z);
    for(const [r,f] of rafts){f.position.set(r.x-O,r.h,r.z);f.rotation.z=r.tilt;f.visible=r.x-O<F.x1+.4&&r.x-O>CH.x0+.2}
    const time=s?.time||0;
    for(let i=0;i<3;i++)currents.value.setComponent(i,-CH.lanes[i].flow*time*.14);
    for(const roller of rollers)roller.rotation.z=1.7*time/.42;
    // Slow drift of the ripple glints with the raft flow (west), plus a faint cross-chute sway.
    glints.offset.set(time*.038,.004*Math.sin(time*.5));
    parkMark?.(6);
  };
  // The happy shots borrow an open park for the length of one draw.
  yield;const shell=(s,camera,warm,defer=false,hubStamp,parkMark)=>{
    CN.previewGuests=!!(montage.active&&d.active);
    try{draw(CN.previewGuests?montage.present(s,warm):s,camera,defer&&!montage.active,hubStamp,parkMark)}
    finally{CN.previewGuests=false;montage.restore()}
  };
  yield;shell.montage=montage;
  yield;shell.waveFollow=waveFollow;
  shell.tutorialPlants=millView?.foreground;
  yield;shell.splashSight=splashSight;
  yield;shell.canyon=canyon;
  // Three uploads the canvas before rasterization rejects the back of a
  // single-sided sign. Both triangles of each private PlaneGeometry wind
  // toward local +Z. Test the final eye against that plane before projection,
  // leaving near and grazing views to Three. Frames and posts stay in place.
  const hiddenFaces=[],normal=new T.Vector3(),axis=new T.Vector3(),toEye=new T.Vector3();
  shell.hideLessonBacks=(camera,renderer)=>{
    if(!d.active||!live.visible||!lessonSigns?.visible||lessonSigns.parent!==live||
       scene.overrideMaterial||renderer.xr.isPresenting||!camera.isPerspectiveCamera||
       camera.parent||camera.isArrayCamera||!camera.matrixAutoUpdate||!camera.matrixWorldAutoUpdate||
       camera.scale.x!==1||camera.scale.y!==1||camera.scale.z!==1||
       !(camera.projectionMatrix.elements[0]>0&&camera.projectionMatrix.elements[5]>0))return;
    live.updateWorldMatrix(true,false);
    lessonSigns.updateMatrixWorld(); // stationaryRoot reuses the rigid subtree
    for(const {panel,geo,position,index,material:m} of lessonFaces){
      if(!panel.visible||panel.parent?.parent!==lessonSigns||panel.children.length||panel.castShadow||panel.receiveShadow||
         panel.geometry!==geo||geo.attributes.position!==position||geo.index!==index||
         position.version||index.version||geo.morphAttributes.position||
         panel.material!==m||m.side!==T.FrontSide||m.wireframe||
         m.onBeforeRender!==T.Material.prototype.onBeforeRender||
         m.onBeforeCompile!==T.Material.prototype.onBeforeCompile||
         panel.onBeforeRender!==T.Object3D.prototype.onBeforeRender)continue;
      const world=panel.matrixWorld;
      normal.setFromMatrixColumn(world,0).cross(axis.setFromMatrixColumn(world,1)).normalize();
      if(!(normal.dot(axis.setFromMatrixColumn(world,2))>0))continue;
      toEye.setFromMatrixPosition(world).sub(camera.position);
      const behind=normal.dot(toEye);
      if(behind>4&&behind*behind>.01*toEye.lengthSq()){
        hiddenFaces.push(panel);panel.visible=false;
      }
    }
  };
  shell.restoreLessonFaces=()=>{while(hiddenFaces.length)hiddenFaces.pop().visible=true};
  // These roots are direct children of g or live. Fall back to scene lookup if detached.
  shell.palmTowerParts=()=>palmTowerParts.every(o=>o?.parent?.parent===scene)?palmTowerParts:null;
  yield;shell.finishApproach=camera=>{
    const s=pendingApproach;pendingApproach=null;if(s)presentApproach(s,camera);
    if(s&&pendingVisitors){
      pendingVisitors=false;
      presentVisitors(s,camera);
      if(!pendingWave)wakes.draw();
    }
  };
  yield;shell.finishWave=(camera,parkMark)=>{
    const p=pendingWave;pendingWave=null;if(!p)return;
    parkMark?.(7);
    if(!p.off){const show=waveShow(camera);if(show){show.final=true;try{waveView?.(p.t,p.cut,show)}finally{show.final=false}}else waveView?.(p.t,p.cut,null)}
    wakes.draw();
    parkMark?.(8);
  };
  // The old corridor occluder planes do not exist in the mill.
  yield;shell.tutorialOccluders=()=>null;
  yield;shell.pondOccluders=()=>d.active&&live.visible?pondSpineProof():null;
  yield;shell.chooseSpatial=(camera,renderer)=>{
    if(!d.active)return;
    // The death orbit is applied after draw. Cut just the span between
    // that final lens and the fallen player. Never touch the vault rail.
    const eye=camera.position;
    for(const {rail:r,mesh} of southRails){
      const t=roofDefeat&&eye.z>r.z?(r.z-player.z)/(eye.z-player.z):-1;
      mesh.visible=!(t>0&&t<1&&Math.abs(player.x+(eye.x-player.x)*t-r.x)<r.w/2+.85&&
        player.y+(eye.y-player.y)*t<r.h+.45);
    }
    under.chooseFar?.(camera);d.pools.wave.waves.opticsPilot?.drawRange(camera);chooseSpatialBatches([...railCells,shellCells],camera,scene,renderer);
  };
  yield;galleryOccluders.sort((a,b)=>a.z-b.z);
  if(galleryOccluders.length===2&&shellBake)
    galleryOccluders[0].corner=galleryCorner(O,shellBake,()=>shellCells,westGallery,galleryExtension);
  yield;shell.wallOccluders=()=>d.active&&g.visible&&galleryOccluders.length===2&&galleryOccluders.every(w=>!w.b.broken)&&
      shellBake?.parent===g&&(shellBake.visible||shellCells?.parent===g&&shellCells.visible)&&
      !shellBake.material.transparent&&shellBake.material.depthWrite&&shellBake.material.colorWrite?
      (westGallery.length===2&&westGallery.every(b=>!b.broken)?
        [...galleryOccluders,{x:O+69,z0:12.1,z1:31.9,y0:.1,y1:31.9},{x:O+69,z0:32.1,z1:37.9,y0:.1,y1:19.9},...(galleryDeck&&!galleryDeck.b.broken?[galleryDeck]:[])]:galleryDeck&&!galleryDeck.b.broken?[...galleryOccluders,galleryDeck]:galleryOccluders):null;

  yield;shell.pressureOccluders=()=>d.active&&g.visible&&pressureNorth&&!pressureNorth.b.broken&&
      shellBake?.parent===g&&(shellBake.visible||shellCells?.parent===g&&shellCells.visible)&&
      !shellBake.material.transparent&&shellBake.material.opacity===1&&shellBake.material.depthTest&&shellBake.material.depthWrite&&shellBake.material.colorWrite?pressureNorth:null;
  // Main-menu preview: moving water only. Guests, crew, bots and rides hold still.
  yield;shell.scenery=(s,camera)=>{
    if(!d.active)return;
    const t=s.time;
    fountainView.update(t,d.evac.offline?4:0);
    riverWater.update(t);splashPadView(s,camera,player);
    stream(t,Math.max(d.water.surface,0),camera);
    updateGapPontoons();
    if(d.slide.ready()){animateSlide(t,true);for(const animate of sideFlumes)animate(t,true)}
    if(d.orange.ready())animateOrange(t,true);
  };
  yield;shell.arenaOccluders=()=>d.active&&g.visible&&arenaSolid.length===4&&arenaSolid.every(w=>!w.b.broken)&&
      shellBake?.parent===g&&(shellBake.visible||shellCells?.parent===g&&shellCells.visible)&&
      !shellBake.material.transparent&&shellBake.material.depthWrite&&shellBake.material.colorWrite?
      {bounds:d.works.arena413.camera,walls:arenaSolid}:null;
  yield;live.traverse(measuredTightMesh);
  yield;return shell;
}

// Paint on the local +Z face. Each diagonal crosses its
// centreline at mid-height. Half stripes close the panel exactly at both margins.
function clearanceBand(parent,color,x,y,z,width,height,count){
  const shapes=[],pitch=width/count,run=.43*pitch;
  for(let i=0;i<=count;i++){
    const u=i*pitch-width/2,s=new T.Shape();
    s.moveTo(u,-height/2);
    if(i<count)s.lineTo(u+run,-height/2);
    s.lineTo(u,height/2);
    if(i)s.lineTo(u-run,height/2);
    shapes.push(s);
  }
  return part(parent,new T.ShapeGeometry(shapes),color,x,y,z);
}

// Pump gallery. Fixed steelwork shares one bake with the park. Only the
// shafts, indicator lamps, water columns and moving gates update each frame.
// Static finishes in the same room frame as the trusses and compressors.
// Two bounded colour batches. Model the light strips with painted facets,
// never shadow the equipment or put a light in the runtime update.
function hallFinishes(room,bays){
  const navy=0x18344d,blue=0x33536b,steel=0x7392a4,edge=0xaec1c7;
  const yellow=0xffb621,orange=0xf77b18,cream=0xfff4cb;
  function finish(g){
    const m=bake(g);
    m.material=new T.MeshBasicMaterial({vertexColors:true});
    m.castShadow=m.receiveShadow=false;
    if(g===roof)indexSmallFixed(m,'Pump hall roof');
    if(m.geometry.attributes.position.count===10116){m.userData.fixedDetailIndex=true;indexSmallFixed(m);}
  }
  const roof=group(room);
  // Spans end one truss short of the glass riser and the piston route.
  // Continuous open lights between the warm standing-seam panels.
  for(const [a,b] of [[-22,-15],[-6,5],[15,30]]){
    const z=(a+b)/2;
    box(roof,0xc8b595,98,32.54,z,60,.2,b-a);
    for(let j=0;j<b-a;j++){
      box(roof,0xad9679,98,32.39,a+j+.38,60,.11,.135);
      box(roof,0xead5b3,98,32.39,a+j+.51,60,.11,.11);
    }
    for(const v of [a,b]){
      box(roof,navy,98,32.25,v,60,.38,.38);
      box(roof,steel,98,32.04,v,60,.06,.28);
    }
  }
  for(const [z,length] of [[-10.5,9],[10,10]]){
    for(let x=71;x<128;x+=3)box(roof,blue,x,32.32,z,.13,.17,length);
    box(roof,blue,98,32.22,z,60,.17,.15);
  }
  for(let x=68;x<=128;x+=12){
    box(roof,navy,x,32.27,4,.54,.22,52);
    for(const z of [-9,8,22]){
      box(roof,blue,x,29.76,z,1.07,.14,6.18);
      box(roof,0xfffce1,x,29.589,z,.76,.05,5.78);
    }
  }
  finish(roof);

  const wall=group(room);
  // The end wall beside bay 03 is fitted in works-end-wall.js. Its luminaire
  // lenses are unlit, so they share this batch.
  for(const lens of endWallLenses)box(wall,0xf2ffff,...lens);
  // The view is from the north, so numbering runs from +x to -x.
  for(let x=68;x<=140;x+=12){
    for(let j=1;j<12&&x<140;j++)
      box(wall,0x304e67,x+j,20,29.95,.055,24,.09);
    box(wall,navy,x,19.08,29.65,.88,22,.58);
    box(wall,0x637f95,x,19.12,29.32,.48,21.9,.12);
    for(const y of [9.45,23.44,29.4]){
      box(wall,blue,x,y,29.19,1.06,.84,.33);
      for(const k of [-.32,.32])box(wall,edge,x+k,y,29,.11,.11,.08);
    }
    box(wall,yellow,x,8.25,29.34,1.25,.47,.97);
  }
  box(wall,navy,104,8.69,29.83,72,1.38,.31);
  box(wall,yellow,104,8.32,29.62,72,.18,.17);
  // One continuous cable run on brackets above the header pipe.
  box(wall,navy,104,25.16,29.05,71,.83,.33);
  for(const y of [24.77,25.55])box(wall,edge,104,y,28.83,71,.12,.55);
  for(const y of [25,25.29])box(wall,orange,104,y,28.78,71,.19,.17);
  for(let x=69;x<140;x+=4)box(wall,steel,x,25.16,28.56,.23,1.06,.19);
  for(const [i,x] of bays.entries()){
    box(wall,navy,x,10.57,29.57,10.95,2.18,.6);
    box(wall,blue,x,10.57,29.22,10.6,1.87,.11);
    // A keyed number recess centred on the fascia. Leave the stencil
    // proud of the paint. The paired channels stop inside the panel seam.
    const inlay=(color,dx,z,w,h,c)=>{
      const a=w/2,b=h/2,s=new T.Shape();
      s.moveTo(-a+c,-b);s.lineTo(a-c,-b);
      s.lineTo(a,-b+c);s.lineTo(a,b-c);
      s.lineTo(a-c,b);s.lineTo(-a+c,b);
      s.lineTo(-a,b-c);s.lineTo(-a,-b+c);
      part(wall,new T.ShapeGeometry(s),color,x+dx,10.57,z).rotation.y=Math.PI;
    };
    // Twelve eight-sided inlays keep the wall's fixed index registration.
    inlay(yellow,0,29.154,2.94,1.78,.32);
    inlay(navy,0,29.142,2.78,1.62,.27);
    for(const side of [-1,1]){
      inlay(navy,side*3.34,29.154,3.28,.42,.15);
      inlay(steel,side*3.34,29.142,3.08,.19,.07);
      inlay(navy,side*3.34,29.13,2.96,.096,.038);
      inlay(navy,side*1.97,29.118,.32,.32,.09);
      inlay(edge,side*1.97,29.106,.18,.18,.05);
    }
    // Stencilled bay numbers, batched with the wall instead of three textures.
    for(const [u,mask] of [[x+.53,'abcdef'],[x-.53,['abcdg','abdeg','bc'][i]]]){
      for(const [k,dx,dy] of [['a',0,.64],['b',-.35,.32],['c',-.35,-.32],['d',0,-.64],['e',.35,-.32],['f',.35,.32],['g',0,0]]){
        if(mask.includes(k))box(wall,cream,u+dx,10.57+dy,29.11,dx?.16:.81,dx?.58:.16,.07);
      }
    }
    box(wall,navy,x,27.6,29.65,2.1,1.8,.51);
    box(wall,orange,x,27.6,29.31,1.66,1.37,.26);
    box(wall,0xffde76,x,27.6,29.12,1.45,1.16,.18);
    box(wall,cream,x,27.6,29,1.25,.86,.08);
    for(const j of [-.52,0,.52])box(wall,navy,x+j,27.6,28.92,.088,1.48,.11);
    for(const y of [26.89,28.31])box(wall,blue,x,y,28.96,1.94,.14,.25);
  }
  for(const x of [74,122,134]){
    box(wall,steel,x,27.68,29.74,4.66,2.28,.38);
    box(wall,navy,x,27.68,29.52,4.38,2.06,.13);
    for(let j=-2;j<=2;j++)box(wall,blue,x,27.68+j*.36,29.32,4.06,.17,.29).rotation.x=.28;
  }
  finish(wall);
}

// Auxiliary compressors on the south wall (inside face z=30 in hall coordinates).
// Fixed fittings join the hall batch. Three shared moving parts across all bays.
function southCompressors(room,live,w,finishAsset){
  const bays=[86,98,110],axis=new T.Object3D();
  hallFinishes(room,bays);
  bayDetail(room);
  // Keep the surrounding room and the unlit IDs on their original materials.
  // One fixed draw plus the existing three moving draws share a single shader.
  const g=group(room),surface=new T.MeshStandardMaterial({vertexColors:true});
  surface.name='Compressor finishes';
  surface.onBeforeCompile=finishShader;
  surface.customProgramCacheKey=()=>'park-mr-1';
  finishAsset?.visor?.(surface); // same filtered light cards as the park metals
  surface.envMapIntensity=1.06;

  // Author each finish on its source part. The bake keeps base colour and
  // expands triangles in child order. Carry two normalized bytes alongside.
  const finish=(color,metalness,roughness)=>new T.MeshStandardMaterial({color,metalness,roughness});
  const ink=finish(0x18334a,0,.49),deep=finish(0x071b2b,0,.71),cradle=finish(0x324e63,0,.53);
  const teal=finish(0x16899e,0,.35),casting=finish(0x207f90,0,.42),barrel=finish(0x2195a8,0,.31);
  const steel=finish(0xc5cdd3,.96,.32),alloy=finish(0xa4b0b8,.93,.41),iron=finish(0x8998a5,.91,.44);
  const bright=finish(0xd8dfe4,.97,.21),vaneMetal=finish(0xc7d2d8,.95,.33);
  const amber=finish(0xffb51b,0,.34),brass=finish(0xeeb762,.94,.29);
  // Glossy instrument enamel and printed scales. No extra transparent shell.
  const white=finish(0xe4f7f4,0,.13),red=finish(0xff4624,0,.28),mark=finish(0x11283a,0,.3);
  function finishBatch(parts){
    const spans=parts.children.map(({geometry,material})=>[
      geometry.index?.count??geometry.attributes.position.count,
      Math.round(material.metalness*255),Math.round(material.roughness*255)
    ]);
    const mesh=bake(parts,'Compressor finishes',surface);
    const mr=new Uint8Array(mesh.geometry.attributes.position.count*2);
    let at=0;
    for(const [count,m,r] of spans)for(let j=0;j<count;j++){
      mr[at++]=m;mr[at++]=r;
    }
    mesh.geometry.setAttribute('parkMR',new T.BufferAttribute(mr,2,true));
    return mesh;
  }
  function moving(build){
    const parts=new T.Group();
    build(parts);
    const mesh=finishBatch(parts),copies=new T.InstancedMesh(mesh.geometry,mesh.material,bays.length);
    copies.boundingSphere=new T.Sphere(new T.Vector3(98,17,29),21);
    live.add(copies);
    return copies;
  }
  // Turned profiles run from the back towards the viewer. Split the
  // profile at material breaks so the machined seats keep a hard edge.
  function turn(parent,color,x,y,z,profile,n=24,tilt=-Math.PI/2){
    const path=profile.map(([r,h])=>new T.Vector2(r,h));
    const shell=part(parent,new T.LatheGeometry(path,n),color,x,y,z);
    shell.rotation.x=tilt;
    return shell;
  }
  function face(parent,color,x,y,z,points){
    const shape=new T.Shape(points.map(([u,v])=>new T.Vector2(u,v)));
    part(parent,new T.ShapeGeometry(shape),color,x,y,z).rotation.y=Math.PI;
  }
  const disk=(parent,c,x,y,z,r,n=32)=>{
    part(parent,new T.CircleGeometry(r,n),c,x,y,z).rotation.y=Math.PI;
  };
  const rotor=moving(m=>{
    // Seven twisted vanes. The trailing edge rolls away into the throat.
    // Keep the one amber phase marker on the same blade as before.
    const points=[],indices=[];
    for(let j=0;j<=7;j++){
      const t=j/7,r=.44+1.68*t,a=.45*t*t-.17,span=.78-.28*t;
      for(const f of [0,.43,1]){
        const u=a+span*(f-.5);
        points.push(r*Math.cos(u),r*Math.sin(u),.18*f-.09*Math.sin(f*Math.PI)+.055*t);
      }
      if(j)for(const k of [3*j,3*j+1])indices.push(k-3,k-2,k,k,k-2,k+1);
    }
    const vane=new T.BufferGeometry();
    vane.setAttribute('position',new T.Float32BufferAttribute(points,3));
    vane.setIndex(indices);vane.computeVertexNormals();
    for(let i=0;i<7;i++)part(m,vane,i?vaneMetal:amber).rotation.z=i*2*Math.PI/7;
    turn(m,iron,0,0,0,[[.62,-.22],[.62,.08],[.55,.18],[.44,.21]]);
    turn(m,steel,0,0,0,[[.44,.21],[.4,.27],[.26,.27],[.22,.23]]);
    disk(m,ink,0,0,-.23,.222);
    disk(m,brass,0,0,-.24,.155,6);
  });
  const ram=moving(m=>{
    rod(m,bright,0,0,0,.34,5.6);
    turn(m,ink,0,0,0,[[.35,-.37],[.62,-.37],[.76,-.24],[.76,.24],[.62,.37],[.35,.37]],16,0);
    turn(m,amber,0,0,0,[[.76,-.2],[.79,-.16],[.79,.16],[.76,.2]],16,0);
  });
  const needle=moving(m=>{
    face(m,red,0,0,0,[[-.09,-.24],[.09,-.24],[.049,.61],[0,.81],[-.049,.61]]);
    disk(m,ink,0,0,-.024,.155,16);
    disk(m,steel,0,0,-.042,.076,12);
  });
  for(const y of [12,22]){
    rod(g,steel,98,y,29,.38,38).rotation.z=Math.PI/2;
    for(const x of [80,92,104,116]){
      const union=turn(g,iron,x,y,29,[[.38,-.34],[.47,-.26],[.47,-.08],[.51,-.05],
        [.51,.05],[.47,.08],[.47,.26],[.38,.34]],12,0);
      union.rotation.z=Math.PI/2;
    }
  }
  for(const x of bays){
    const cx=x-1.5,rx=x+3;
    box(g,ink,x,17,29.84,10.6,9.8,.3);
    // Stamped cradle with cropped shoulders and a separate cylinder well.
    face(g,cradle,cx,17,29.66,[[-3.31,-4.54],[3.31,-4.54],[3.31,1.84],
      [1.68,4.52],[-1.68,4.52],[-3.31,1.84]]);
    face(g,deep,rx,17,29.65,[[-1.29,-4.5],[1.29,-4.5],[1.29,4.5],[-1.29,4.5]]);
    for(const s of [-1,1]){
      box(g,alloy,x+s*5,17,29.58,.16,9.6,.24);
      // Opposed cylinders: manifold neck, shouldered barrel and shaft gland.
      const end=17+s*5,tilt=s>0?Math.PI:0;
      const sleeve=(c,path)=>turn(g,c,rx,end,28.86,path,16,tilt);
      rod(g,iron,rx,end,29,.45,1.32).rotation.z=Math.PI/2;
      sleeve(iron,[[.28,.05],[.41,.41],[.63,.55]]);
      sleeve(barrel,[[.63,.55],[.83,.74],[.83,2.62],[.91,2.74]]);
      sleeve(steel,[[.91,2.74],[.91,2.95],[.78,3.05],[.54,3.05]]);
      sleeve(ink,[[.54,3.05],[.54,3.18],[.32,3.18]]);
      sleeve(alloy,[[.83,.86],[.87,.9],[.87,1.01],[.83,1.05]]);
      rod(g,iron,cx,17+s*3.58,29,.35,2.84);
      turn(g,alloy,cx,end,29,[[.35,.34],[.48,.4],[.48,.56],[.35,.63]],12,tilt);
      for(const dy of [-1,1]){
        const u=cx+2.27*s,v=16.35+2.27*dy;
        const lug=new T.Shape();
        lug.moveTo(-.44,-.81);lug.lineTo(.44,-.81);
        lug.lineTo(.44,.21);lug.lineTo(.21,.44);
        lug.lineTo(-.21,.44);lug.lineTo(-.44,.21);
        const foot=part(g,new T.ExtrudeGeometry(lug,{depth:1.49,bevelEnabled:false}),casting,u,v,28.21);
        foot.rotation.z=Math.atan2(-s,dy);
        disk(g,ink,u,v,28.18,.22,12);
        disk(g,steel,u,v,28.15,.145,6);
      }
    }
    // Rolled bellmouth and recessed stator. Vane tips stop at r=2.12.
    const rim=(c,path)=>turn(g,c,cx,16.35,29,path,40);
    rim(teal,[[2.69,-.66],[2.8,-.4],[2.8,.73],[2.72,1.16],[2.57,1.34]]);
    rim(steel,[[2.57,1.34],[2.5,1.42],[2.37,1.42]]);
    rim(alloy,[[2.37,1.42],[2.26,1.36],[2.21,1.2]]);
    rim(deep,[[2.21,1.2],[2.21,.53],[2.15,.46]]);
    disk(g,deep,cx,16.35,28.56,2.18,40);
    // Instrument bezel, enamel dial, operating range and high stop.
    const dial=(c,path)=>turn(g,c,cx,20.36,29,path,32);
    dial(ink,[[.84,-.6],[1.12,.56],[1.12,1.09],[1.06,1.2]]);
    dial(bright,[[1.06,1.2],[1,1.26],[.93,1.26],[.89,1.16]]);
    disk(g,white,cx,20.36,27.86,.91);
    function scale(c,lo,hi,inner,outer,n){
      const arc=new T.RingGeometry(inner,outer,n,1,Math.PI/2-hi,hi-lo);
      part(g,arc,c,cx,20.36,27.836).rotation.y=Math.PI;
    }
    scale(red,1.06,1.62,.72,.86,8);
    scale(teal,-1.62,1.02,.76,.86,24);
    for(let j=-6;j<=6;j++){
      const u=j*Math.PI/12,d=j%2?.022:.044;
      scale(mark,u-d,u+d,j%2?.62:.5,.71,3);
    }
  }
  const fixed=finishBatch(g);
  fixed.name='Compressor bank';
  indexStaticStone(fixed,33000);
  worksEndWall(room,surface);
  worksBoothBase(room,surface);
  const set=(i,mesh,x,y,z,a)=>{
    axis.position.set(x,y,z);axis.rotation.z=a;axis.updateMatrix();mesh.setMatrixAt(i,axis.matrix);
  };
  let last;
  return (t,running=w.online)=>{
    if(!running&&last===false)return;
    last=running;
    for(let i=0;i<bays.length;i++){
      const x=bays[i],phase=i*Math.PI*2/3+(last?t*3.2:0);
      set(i,rotor,x-1.5,16.35,27.94,phase);
      set(i,ram,x+3,17+.97*Math.sin(phase),28.86,0);
      set(i,needle,x-1.5,20.36,27.76,last?.72+.09*Math.cos(phase):-1.32);
    }
    rotor.instanceMatrix.needsUpdate=ram.instanceMatrix.needsUpdate=needle.instanceMatrix.needsUpdate=true;
  };
}

// One flush grid, from the north instruments to the glass.
function controlFloor(live,w){
  const tile=document.createElement('canvas');
  tile.width=608;tile.height=832;
  const ctx=tile.getContext('2d');
  let seed=61;
  const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
  ctx.scale(tile.width/760,tile.height/1040);
  ctx.fillStyle='#375666';ctx.fillRect(0,0,760,1040);
  ctx.fillStyle='#233e51';ctx.fillRect(21,8,718,1024);
  for(let row=0;row<10;row++)for(let col=0;col<7;col++){
    const x=23+102*col,y=10+102*row;
    // Folded steel lip, narrow gasket and a satin resin face.
    ctx.fillStyle='#81a0a8';ctx.fillRect(x+1,y+1,100,100);
    ctx.fillStyle='#476775';ctx.fillRect(x+2,y+2,99,99);
    const v=Math.floor(rnd()*9)-4;
    ctx.fillStyle='rgb('+(91+v)+','+(128+v)+','+(140+v)+')';
    ctx.fillRect(x+2,y+2,98,98);
    for(const offset of [7,95]){
      ctx.fillStyle='#314e5e';ctx.beginPath();ctx.arc(x+offset,y+offset,2.3,0,2*Math.PI);ctx.fill();
      ctx.fillStyle='#97acb2';ctx.beginPath();ctx.arc(x+offset,y+offset-.35,1.4,0,2*Math.PI);ctx.fill();
    }
    // Short, broken rub marks, kept off the gasket and fasteners.
    if(rnd()<.55){
      ctx.save();ctx.translate(x+27+48*rnd(),y+27+48*rnd());ctx.rotate(Math.PI*rnd());
      ctx.fillStyle='rgba(213,229,221,.14)';
      for(let i=0;i<5;i++)ctx.fillRect(-13+10*rnd(),i*1.7,5+12*rnd(),.85);
      ctx.restore();
    }
  }
  for(const tone of ['rgba(22,49,64,.15)','rgba(221,234,223,.13)']){
    ctx.fillStyle=tone;
    for(let i=0;i<2400;i++)ctx.fillRect(760*rnd(),1040*rnd(),1,2);
  }
  // Rubber foot mats with a radiused brass inlay at the live console.
  function mat(x,z,a,b,key){
    ctx.beginPath();(ctx.roundRect||ctx.rect).call(ctx,(x-55-a/2)*40,(z+22-b/2)*40,a*40,b*40,26);
    ctx.fillStyle='#20394a';ctx.fill();ctx.lineWidth=5;
    ctx.strokeStyle=key?'#f2b44b':'#82afaf';ctx.stroke();
  }
  mat(w.consoleBay.x,-18.28,9.22,6.8,true);
  mat(69.5,-2.88,7.25,4.8,false);
  const map=new T.CanvasTexture(tile);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const finish=new T.MeshPhongMaterial({map,shininess:24,specular:0x20282a});
  const deck=part(live,new T.PlaneGeometry(19,26),finish,64.5,20.012,-9);
  deck.rotation.x=-Math.PI/2;deck.castShadow=false;
  deck.name='Pump cabin access floor';
}

// Two full-height sightlines meeting at one post. The same solid glass
// footprints still protect the drop and locate the frames. Use one thin,
// two-sided pane per run, with highlights concentrated above eye level.
function controlCabin(g,live,legacy,bay){
  const ink=0x112f4c,steel=0x87a8ba,edge=0xc2d5da,blue=0x355e77,amber=0xffb825;
  const tex=document.createElement('canvas');tex.width=tex.height=256;
  const ctx=tex.getContext('2d'),wash=ctx.createLinearGradient(0,0,0,256);
  wash.addColorStop(0,'#51caff79');wash.addColorStop(.43,'#0baedb50');
  wash.addColorStop(.72,'#10bdec23');wash.addColorStop(1,'#41d5ff18');
  ctx.fillStyle=wash;ctx.fillRect(0,0,256,256);
  for(const [x,w] of [[-54,32],[-14,6],[138,17],[162,5]]){
    const shine=ctx.createLinearGradient(0,0,0,235);
    shine.addColorStop(0,'#e5fcff46');shine.addColorStop(1,'#b9f1ff00');
    ctx.fillStyle=shine;ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+w,0);
    ctx.lineTo(x+w+113,256);ctx.lineTo(x+113,256);ctx.fill();
  }
  const map=new T.CanvasTexture(tex);map.colorSpace=T.SRGBColorSpace;
  const glass=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,side:T.DoubleSide});
  glass.forceSinglePass=true;
  const frame=group(g);
  function pane(b,x,z){
    const east=b.d>b.w,length=east?b.d:b.w;
    const sheet=part(live,new T.PlaneGeometry(length,10.6),glass,x,25.5,z);
    if(east)sheet.rotation.y=Math.PI/2;
    sheet.castShadow=sheet.receiveShadow=false;
    for(const [y,h,depth,c] of [[20.15,.3,.84,ink],[20.36,.12,.72,edge],[26.18,.32,.56,ink],
      [26.39,.09,.51,steel],[30.65,.64,.85,ink],[30.27,.12,.57,steel]]){
      box(frame,c,x,y,z,east?depth:length,h,east?length:depth);
    }
    for(const side of [-1,1]){
      if(side===1&&length>3)continue;
      const u=x+(east?0:side*(length/2-.19)),v=z+(east?side*(length/2-.19):0);
      box(frame,blue,u,25.5,v,.54,11,.54);
      box(frame,steel,u,25.5,v,.39,11,.59);
    }
  }
  // Brushed corner and bolted fishplates. Leave both lower panes uninterrupted.
  box(frame,steel,74,25.5,4,.66,11,.66);
  for(const side of [-1,1]){
    box(frame,edge,74+side*.31,25.5,4,.11,10.84,.51);
    box(frame,edge,74,25.5,4+side*.31,.51,10.84,.11);
  }
  for(const y of [20.35,26.18,30.57]){
    box(frame,ink,74,y,4,1,.65,1);
    for(const i of [-.28,.28]){
      box(frame,edge,74+i,y,4.52,.12,.12,.08);
      box(frame,edge,74.52,y,4+i,.08,.12,.12);
    }
  }
  // Enclose the cabin under the truss. No new light or shadow pass.
  box(frame,ink,64.6,31,-1,20.5,.46,11.7);
  for(const x of [57,61,65,69,73]){
    box(frame,blue,x,30.71,-1,3.91,.14,9.72);
    box(legacy,0xfff7cf,x,30.61,-.48,.55,.09,5.7);
  }
  for(const y of [19.42,19.83]){
    box(frame,y<19.7?ink:steel,69,y,4.12,10.7,.36,.34);
    box(frame,y<19.7?ink:steel,74.16,y,-1,.4,.36,10.53);
  }
  for(const y of [12.15,12.95]){
    const col=y>12.5?0xffe9b7:0x11b9bf;
    // On the wall itself, behind the fitted livery of works-booth-base.js.
    box(frame,col,69.25,y,4.03,9.5,.76,.07);
    box(frame,col,74.03,y,-1.03,.07,.76,10.17);
  }
  for(const x of [65,67,69,71,73])box(frame,blue,x,14,4.03,.085,11.84,.07);
  // Readouts set into the back wall, away from the switch and both doors.
  const first=frame.children.length,old=legacy.children.length;
  box(frame,ink,69.3,23.92,-5.43,9.12,7.72,.19);
  box(frame,blue,69.3,23.98,-5.28,8.78,7.38,.14);
  box(legacy,ink,69.3,23.68,-5.15,8.22,4.19,.16);
  for(let j=0;j<3;j++){
    const x=66.72+j*2.57;
    rod(legacy,steel,x,24.48,-5.02,1,.17).rotation.x=Math.PI/2;
    rod(legacy,0xecfaff,x,24.48,-4.91,.82,.12).rotation.x=Math.PI/2;
    for(let i=-2;i<=2;i++)box(legacy,i===2?0xe84d25:ink,x+.61*Math.sin(i*.79),24.48+.61*Math.cos(i*.79),-4.82,.075,.17,.04).rotation.z=-i*.79;
    box(legacy,ink,x,24.48,-4.77,.07,.97,.06).rotation.z=.85-j*.69;
    // Rake the existing readouts within the gauge panel's depth.
    // Keep every face a direct child for the existing cabin bake.
    const tilt=-.14,c=Math.cos(tilt),s=Math.sin(tilt);
    const display=(color,u,v,z,w,h,d)=>{
      box(legacy,color,x+u,22.71+v*c-z*s,-5.01+v*s+z*c,w,h,d).rotation.x=tilt;
    };
    display(steel,0,0,-.03,2.28,1.16,.15);
    display(ink,0,0,.048,2.13,1.01,.055);
    // cabinetArt mounts the live status lamps on this glass until Station loads.
    display(0x09273e,0,0,.078,1.99,.86,.025);
  }
  for(const x of [65.47,73.16]){
    box(legacy,ink,x,26.19,-5.09,.48,1.09,.33);
    box(legacy,amber,x,26.19,-4.89,.31,.84,.16);
  }
  // Same rigid translation for the fallback gauges and their recess.
  for(const m of [...frame.children.slice(first),...legacy.children.slice(old)]){
    m.position.x+=bay.x-69.29;m.position.z+=bay.z;
  }
  box(frame,ink,bay.x,23.92,-21.95,9.1,7.7,.15);
  box(frame,steel,bay.x,27.73,-21.56,9.12,.12,.81);
  function serviceBay(x,z,yaw,width,equipped=false){
    const c=Math.cos(yaw),s=Math.sin(yaw),end=width/2;
    const plate=(col,u,h,w,t,depth=.04,v=.03,parent=frame)=>{
      const m=box(parent,col,x+c*u+s*v,20+h,z-s*u+c*v,w,t,depth);
      m.rotation.y=yaw;
    };
    for(let u=-end+.85;u<end;u+=.85)plate(0x37566e,u,5.31,.036,10.6);
    plate(ink,0,.21,width,.4,.09);
    plate(0x07acb3,0,1.24,width,.66,.04,.07);
    plate(0xffeaca,0,1.86,width,.49,.04,.07);
    for(const u of [-end+.27,end-.27]){
      plate(ink,u,5.43,.44,10.86,.12,.09);
      plate(steel,u,5.43,.23,10.86,.06,.17);
      for(const h of [.5,6.24,9.5]){
        plate(blue,u,h,.51,.65,.08,.22);
        for(const dy of [-.18,.18])plate(edge,u,h+dy,.09,.09,.05,.29);
      }
      plate(amber,u,.17,.54,.31,.1,.25);
    }
    if(equipped){
      // Paired cable trays descend to a shallow louvred junction cabinet.
      const feed=yaw===0?-2.64:-end*.52;
      for(const [i,col] of [0xf98018,amber].entries()){
        const u=feed+i*.23,h=7.05-i*.23;
        plate(col,(end+u)/2,h,end-u,.115,.1,.23);
        plate(col,u,(h+4.3)/2,.115,h-4.3,.1,.23);
      }
      plate(ink,end-.28,6.935,.55,.86,.18,.26);
      plate(steel,end-.28,6.935,.35,.64,.06,.39);
      for(let u=feed+.81;u<end-.6;u+=2.1){
        plate(ink,u,6.935,.27,.71,.1,.13);
        plate(steel,u,6.935,.13,.62,.07,.32);
      }
      for(const h of [5.05,6.27])plate(steel,feed+.115,h,.56,.13,.07,.32);
      plate(ink,feed,3.47,1.97,2.24,.14,.15,legacy);
      plate(steel,feed,3.47,1.76,2.06,.08,.26,legacy);
      for(let k=0;k<5;k++)plate(blue,feed,3.1+.18*k,1.34,.094,.045,.32,legacy);
      plate(amber,feed,4.18,1.36,.14,.05,.32,legacy);
      const u=end*.35;
      // Caged amber fitting, colour only.
      plate(ink,u,5.35,1.42,.81,.12,.12,legacy);
      plate(0xffda87,u,5.35,1.19,.55,.1,.22,legacy);
      for(const du of [-.4,0,.4])plate(blue,u+du,5.35,.052,.64,.05,.29,legacy);
    }
  }
  serviceBay(55,-14.25,Math.PI/2,15.5,true);
  serviceBay(69.28,-22,0,8.54,true);
  serviceBay(55,-4.5,Math.PI/2,4);
  // Bake after all the pane runs have contributed their steelwork.
  return {pane,glass,finish(){const m=bake(frame);m.castShadow=false;indexSmallFixed(m,'Pump cabin frame')}};
}

// A small indexed batch for the fixed gallery finishes. Each folded face
// has its own normal, with shared reflection cards on the metal only.
function galleryFinish(parent,name,finishAsset){
  const xyz=[],rgb=[],mr=[],ix=[];
  function quad(a,b,c,d,color,metal=.08,rough=.57){
    const i=xyz.length/3;
    for(const [x,y,z,tint=color] of [a,b,c,d]){
      xyz.push(x,y,z);rgb.push(...new T.Color(tint).toArray());mr.push(metal,rough);
    }
    ix.push(i,i+1,i+2,i,i+2,i+3);
  }
  function flat(x0,x1,z0,z1,y,...args){
    quad([x0,y,z0],[x0,y,z1],[x1,y,z1],[x1,y,z0],...args);
  }
  function build(material){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setIndex(ix);
    g.computeVertexNormals();
    if(!material){
      g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
      g.setAttribute('parkMR',new T.Float32BufferAttribute(mr,2));
      material=new T.MeshStandardMaterial({vertexColors:true});
      material.onBeforeCompile=finishShader;material.customProgramCacheKey=()=>'park-mr-1';
      finishAsset?.visor?.(material);
    }
    const mesh=part(parent,g,material);
    mesh.name=name;mesh.castShadow=false;
    return mesh;
  }
  return {quad,flat,build};
}

// WorksReturn ends at plaza x65. Continue its 18/7 course and .026 top
// across the throat. The last course meets the plain hall at grade.
function fitHallFloor(live,finishAsset){
  const f=galleryFinish(live,'Pump Hall · fitted floor',finishAsset);
  const y=8.026,end=78.64;
  f.flat(65,end,38,48,8.009,0x344a59);
  const rows=[38,30+4*18/7,30+5*18/7,30+6*18/7,48];
  for(let i=0;i<6;i++)for(let j=0;j<4;j++){
    const x=65+i*(end-65)/6,z=rows[j],w=(end-65)/6,d=rows[j+1]-z;
    const rect=(r,h)=>[[x+r,h,z+r],[x+r,h,z+d-r],[x+w-r,h,z+d-r],[x+w-r,h,z+r]];
    const foot=rect(.009,8.009),face=rect(.022,y);
    const tint=new T.Color((i+j)%2?0x657480:0x64717b).lerp(new T.Color(0xadb2b1),i*.13).getHex();
    f.quad(...face,tint,.08,.52);
    for(let k=0;k<4;k++){
      const l=(k+1)%4;
      f.quad(foot[k],foot[l],face[l],face[k],0x87949b,.32,.4);
    }
  }
  // One flush sill with inset seals. No overlay on the adjacent hall.
  const section=[[end,8.009],[78.68,y],[78.71,y],[78.93,8.011],[78.96,8.011],[79,8]];
  const trim=[0x354959,0xb0c1c6,0x8597a1,0xb0c1c6,0x354959];
  for(let i=1;i<section.length;i++){
    const [a,h]=section[i-1],[b,k]=section[i];
    f.quad([a,h,38],[a,h,48],[b,k,48],[b,k,38],trim[i-1],.63,.34);
  }
  // Join the two existing aisle stripes at their measured endpoints.
  for(const z of [41.5,46.5]){
    const a=[65,8.037,z-.0575],b=[65,8.037,z+.0575],c=[79.5,8.033,z+.06],d=[79.5,8.033,z-.06];
    f.quad(a,b,c,d,0xffbb22,.02,.55);
    for(const [u,v] of [[a,d],[c,b]])
      f.quad(u,v,[v[0],8,v[2]],[u[0],8,u[2]],0xd59018);
  }
  f.build();
}

// Keep the one solid collider, the shell sides and its corner count.
// Only the two upward triangles become the opaque bed below the wells.
// The matching perforated lid meets the original side faces at y=20.
function galleryChannels(platform,w,live,finishAsset){
  const {dx,dz}=w.site;
  const room=group(live,dx,0,dz);
  const top=galleryFinish(room,'Gallery · slotted lid');
  const edge=galleryFinish(room,'Gallery · folded channel liners',finishAsset);
  const water=galleryFinish(room,'Gallery · coolant',finishAsset);
  const glass=galleryFinish(room,'Gallery · flush glazing');
  const a=-15,b=-7.96,r=.48;
  // Stop at the inboard edge of PressureKit's tread (z -7.935).
  const geo=platform.geometry.clone(),{position,normal}=geo.attributes;
  for(let i=0;i<position.count;i++)if(normal.getY(i)>.99)
    position.setY(i,.5-.22/platform.scale.y);
  platform.geometry=geo;
  top.flat(55,143,-22,a,20);
  top.flat(55,143,b,-6,20);
  let left=55;
  for(const {x} of w.units){
    top.flat(left,x-r,a,b,20);left=x+r;
    // Nested rings give the return lips, satin seats and dark reveal
    // continuous mitres at both ends, including beneath the cabinet.
    const ring=(t,h)=>[[x-r+t,h,a+t],[x-r+t,h,b-t],[x+r-t,h,b-t],[x+r-t,h,a+t]];
    let outer=ring(0,20);
    for(const [t,h,col,m,s] of [[.035,20,0x253c51,.22,.56],[.114,20,0x92afbb,.68,.32],
        [.145,19.978,0xc2d4d8,.72,.27],[.16,19.978,0x182f44,.1,.5],[.16,19.79,0x17445a,.32,.43]]){
      const inner=ring(t,h);
      for(let j=0;j<4;j++){
        const k=(j+1)%4;
        edge.quad(outer[j],outer[k],inner[k],inner[j],col,m,s);
      }
      outer=inner;
    }
    edge.quad(...outer,0x536f80,.46,.45);
    glass.quad(...ring(.16,19.978));
    const section=[[-.32,.014,0x167995],[-.293,.004,0x7dffff],[-.25,0,0x15dbea],
      [0,0,0x27f4fd],[.25,0,0x15dbea],[.293,.004,0x7dffff],[.32,.014,0x167995]];
    const point=(i,z)=>[x+section[i][0],section[i][1],z,section[i][2]];
    for(let i=1;i<section.length;i++)
      water.quad(point(i-1,a+.16),point(i-1,b-.16),point(i,b-.16),point(i,a+.16),0,.01,.17);
  }
  top.flat(left,143,a,b,20);
  top.build(new T.MeshPhongMaterial({color:platform.material.color,shininess:50,specular:0x444444}));
  edge.build();
  const cover=new T.MeshStandardMaterial({color:0xb6efff,roughness:.19,transparent:true,opacity:.105,depthWrite:false});
  finishAsset?.visor?.(cover);glass.build(cover);
  const liquid=water.build();
  liquid.material.emissive.setHex(0x064654);
  liquid.position.y=19.906;liquid.visible=!!w.fill;
  return ()=>{liquid.visible=!!w.fill};
}

// Sweep from the riser flange down the OUTSIDE of the gallery. Cross
// the fascia plane only below it, into the ribbed panel at y=18.49.
// The same 19 stations drive the fallback, imported bend and depth.
function galleryBend(){
  const path=[],p=[],n=[],ix=[],pi=Math.PI;
  for(let i=0;i<=12;i++){
    const t=pi*i/12;
    path.push([19.9+.76*Math.sin(t),-4.26+.76*Math.cos(t),t]);
  }
  for(let i=0;i<=4;i++){
    const t=pi-i*pi/8;
    path.push([18.99-.5*Math.sin(t),-5.52-.5*Math.cos(t),t]);
  }
  path.push([18.49,-5.75,pi/2]);
  // Twenty samples around the bore, plus independent flat end normals.
  function ring([y,z,t],cap=0){
    for(let i=0;i<20;i++){
      const a=pi*i/10,x=Math.cos(a),v=-Math.sin(a),dy=v*Math.sin(t),dz=v*Math.cos(t);
      p.push(.38*x,y+.38*dy,z+.38*dz);
      if(cap)n.push(0,cap*Math.cos(t),-cap*Math.sin(t));
      else n.push(x,dy,dz);
    }
  }
  for(const row of path)ring(row);
  for(let k=0;k<path.length-1;k++)for(let i=0;i<20;i++){
    const a=k*20+i,b=k*20+(i+1)%20;
    ix.push(a,b,b+20,a,b+20,a+20);
  }
  ring(path[0],-1);ring(path.at(-1),1);
  for(let i=1;i<19;i++)ix.push(380,381+i,380+i,400,400+i,401+i);
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geo.setAttribute('normal',new T.Float32BufferAttribute(n,3));
  geo.setIndex(ix);
  function shadow(shade,x){
    const point=i=>[x,path[i][0],path[i][1]];
    for(const [i,j] of [[0,3],[3,6],[6,9],[9,12],[12,13],[13,15],[15,17]])
      shade.rod(point(i),point(j),.35,'Coolant pipework',10);
    shade.rod([x,18.49,-5.55],[x,18.49,-5.92],.59,'Coolant pipework',12);
  }
  return {geo,shadow};
}

// Exact HallPlant Skid export. Its flange comes in three materials.
// Replace only the closed sweep and move the entire second union as
// one rigid assembly. Preserve the original per-finish instance batches.
function fitSkid(skid,bend){
  const parts=['Collar_3','Collar','Collar_2'].map(name=>skid.getObjectByName(name));
  const layout=[[5300,17964,4676],[1512,5904,1392],[2314,4272,2026]];
  if(!parts.every((m,i)=>m?.geometry?.attributes.position.count===layout[i][0]&&
     m.geometry.index?.count===layout[i][1]&&m.geometry.attributes.normal))return false;
  const steel=parts[0].geometry,first=4256,offset=13896;
  // Check the contiguous private component before changing any stream.
  for(let i=0;i<steel.index.count;i++){
    const v=steel.index.getX(i);
    if((v>=first&&v<4676)!==(i>=offset&&i<offset+bend.index.count))return false;
  }
  const turn=new T.Matrix4().makeRotationY(Math.PI).setPosition(0,18.49-20.54,-10.75);
  parts.forEach((m,i)=>{
    const g=m.geometry.clone(),{position:p,normal:n}=g.attributes,v=new T.Vector3();
    if(!i){
      p.array.set(bend.attributes.position.array,first*3);
      n.array.set(bend.attributes.normal.array,first*3);
      for(let k=0;k<bend.index.count;k++)g.index.setX(offset+k,first+bend.index.getX(k));
    }
    for(let k=layout[i][2];k<p.count;k++){
      v.fromBufferAttribute(p,k).applyMatrix4(turn);p.setXYZ(k,v.x,v.y,v.z);
      v.fromBufferAttribute(n,k).transformDirection(turn);n.setXYZ(k,v.x,v.y,v.z);
    }
    g.computeBoundingBox();g.computeBoundingSphere();m.geometry=g;
  });
  return true;
}

// The header and its six tees are fixed. Leave the middle of the gallery
// unobstructed, with a flush inspection panel tracing each buried line.
function coolantGallery(g,w,O,plant,hardware){
  const kit=group(g),navy=0x193958,deep=0x102c48,steel=0xb8cbd3,
    silver=0xe3eeec,teal=0x12b5bf,petrol=0x057584,amber=0xffbc03;
  const collar=(x,y,z,r,h,c,across=false,parent=kit)=>{
    const m=part(parent,new T.CylinderGeometry(r,r,h,16),c,x,y,z);
    if(across)m.rotation.z=Math.PI/2;
    return m;
  };
  const rail=w.coolantRail,trim=group(g);
  const coolerShade=sceneryShadows(g);
  hardware.add('Handrail',trim,trim);
  if(rail){
    const a=rail.x-O-rail.w/2,b=a+rail.w,z=rail.z-w.site.dz;
    const y=rail.h-.096;
    box(trim,navy,(a+b)/2,19.74,-5.92,b-a,.44,.28);
    box(trim,amber,(a+b)/2,20.02,-5.86,b-a,.19,.38);
    box(kit,amber,(a+b)/2,20.018,-6.92,b-a,.03,.11);
    // Each inverted U has formed corners and steel foot plates. One top
    // rail runs above each pipe bend without passing through its crown.
    const ends=[a,...w.units.map(u=>u.x-4),131,137,b];
    for(let i=1;i<ends.length;i++){
      const l=ends[i-1]+.19,r=ends[i]-.19,m=(l+r)/2;
      const path=new T.CurvePath();
      const v=(x,h)=>new T.Vector3(x,h,z);
      const line=(x0,h0,x1,h1)=>path.add(new T.LineCurve3(v(x0,h0),v(x1,h1)));
      line(l,20.06,l,y-.3);
      path.add(new T.QuadraticBezierCurve3(v(l,y-.3),v(l,y),v(l+.3,y)));
      line(l+.3,y,r-.3,y);
      path.add(new T.QuadraticBezierCurve3(v(r-.3,y),v(r,y),v(r,y-.3)));
      line(r,y-.3,r,20.06);
      part(trim,new T.TubeGeometry(path,40,.096,7,false),amber);
      const pipe=w.units.find(u=>u.x>l&&u.x<r);
      if(pipe){
        for(const x of [l,r]){
          const end=pipe.x+Math.sign(x-pipe.x)*.8;
          collar((x+end)/2,20.64,z,.065,Math.abs(end-x),amber,true,trim);
          collar(end,(y+20.64)/2,z,.065,y-20.64,amber,false,trim);
        }
      }else collar(m,20.64,z,.065,r-l,amber,true,trim);
      for(const x of [l,r]){
        box(trim,steel,x,20.13,z,.36,.25,.45);
        box(trim,deep,x,20.22,z+.24,.11,.11,.045);
      }
    }
  }
  // Tank shell, compressed cap and rolled steel bands.
  collar(80,24,-17.5,3.5,7.8,teal,false,plant);
  for(const y of [20.38,23.25,27.52]){
    collar(80,y,-17.5,3.57,.34,steel,false,plant);
    collar(80,y+.14,-17.5,3.6,.063,silver,false,plant);
    collar(80,y-.21,-17.5,3.54,.08,petrol,false,plant);
  }
  collar(80,27.91,-17.5,3.46,.47,petrol,false,plant);
  collar(80,28.19,-17.5,2.91,.14,teal,false,plant);
  const last=w.units.at(-1).x;
  collar((83+last)/2,26.32,-18,.57,last-83,steel,true,plant);
  collar(83.65,26.32,-18,.84,.41,petrol,true,plant);
  for(const u of w.units){
    const x=u.x;
    if(x===last){
      // Turn the common header down into the last module.
      ball(plant,steel,x,26.32,-18,.58);
    }else{
      collar(x,26.32,-18,.61,1.2,steel,true,plant);
      for(const side of [-1,1])collar(x+.65*side,26.32,-18,.649,.09,silver,true,plant);
    }
    collar(x,25.04,-18,.51,2.57,steel,false,plant);
    collar(x,24.32,-18,.74,.28,petrol,false,plant);
    collar(x,24.52,-18,.76,.15,steel,false,plant);
    collar(x,25.74,-18,.57,.12,silver,false,plant);
    // Flush dark louvres with slanted blades, upper casing and side seams.
    for(const solid of intakeHousing(kit,x,{teal,petrol,navy,deep,steel,silver,amber})){
      solid.updateMatrix();
      coolerShade.mesh(solid.geometry,solid.matrix,'Coolant cooler cabinet');
    }
    hardware.add('Intake',group(g,x,21.58,-15.013),trim);
    box(trim,deep,x,21.58,-15.013,3.54,1.98,.095);
    for(let j=0;j<6;j++)
      box(trim,teal,x,20.75+j*.32,-14.95,3.62,.135,.19).rotation.x=-.29;
    for(const side of [-1,1]){
      box(kit,petrol,x+side*2.1,21.56,-15.013,.078,2.36,.1);
      for(const y of [20.64,22.57])box(kit,silver,x+side*2.29,y,-15,.09,.09,.09);
    }
    // Recessed panels in the gallery face behind the inspection windows.
    box(kit,0x365670,x,13.78,-5.962,7.93,11.41,.08);
    for(let j=-5;j<=5;j++)box(kit,0x294b66,x+j*.67,13.84,-5.909,.047,11.45,.04);
    for(const y of [12.15,12.95])box(kit,y<12.5?0x11b9bf:0xffe9b7,x,y,-5.854,8,.76,.095);
    for(const h of [11.62,17.92,19.52])collar(x,h,-3.5,.75,.14,petrol);
  }
  // Repeat the upper hall steel and amber work lamps behind the supply line.
  for(let x=83;x<=131;x+=8){
    box(kit,navy,x,25.14,-21.74,.42,10.24,.38);
    box(kit,steel,x,25.14,-21.52,.18,10.24,.13);
    box(kit,navy,x,28.22,-21.25,1.05,1.32,.35);
    box(kit,0xffad21,x,28.22,-21,.83,1.08,.3);
    box(kit,0xfff0b5,x,28.22,-20.79,.65,.84,.16);
    box(kit,navy,x,28.22,-20.66,.07,.98,.07);
  }
  for(const y of [28.98,29.23])box(kit,0xef8224,107,y,-21.24,51,.145,.19);
  for(let x=82;x<133;x+=4)box(kit,steel,x,29.1,-21.09,.21,.63,.21);
  const bakedCoolantStaticRail=bake(trim),bakedCoolantStaticKit=bake(kit);
  bakedCoolantStaticRail.castShadow=bakedCoolantStaticKit.castShadow=false;
  // Keep the efficient baked colour mesh, but cast the full solid cabinet
  // silhouette rather than only the separately authored louvre cassette.
  coolerShade.build();
  if(bakedCoolantStaticRail.geometry.attributes.position.count===23184)indexStaticStone(bakedCoolantStaticRail);
  if(bakedCoolantStaticKit.geometry.attributes.position.count===18828)indexStaticStone(bakedCoolantStaticKit,100000,196608);
}

// A single fluid profile for the six sight glasses, with a bright curved
// meniscus and a few entrained bubbles. The gallery owns the fill timing.
function coolantSightGlass(live,w){
  const count=w.units.length,levels=4,bubbles=8;
  const shell=new T.MeshPhongMaterial({color:0x87efff,transparent:true,opacity:.17,depthWrite:false,shininess:85});
  const glass=new T.CylinderGeometry(.76,.76,5.5,20,1,true);
  const body=new T.CylinderGeometry(.617,.617,1,24,levels,true);
  const tones=[],pos=body.attributes.position,c=new T.Color(),deep=new T.Color(0x046d9f),light=new T.Color(0x69ffff);
  for(let i=0;i<pos.count;i++){
    const h=pos.getY(i)+.5,x=pos.getX(i);
    c.set(0x04ceea).lerp(deep,.55*Math.max(0,.65-h))
      .lerp(light,.53*Math.pow(Math.abs(x)/.617,4)+.28*h);
    tones.push(c.r,c.g,c.b);
  }
  body.setAttribute('color',new T.Float32BufferAttribute(tones,3));
  const fluid=new T.InstancedMesh(body,new T.MeshBasicMaterial({vertexColors:true}),count);
  const rim=new T.InstancedMesh(new T.TorusGeometry(.605,.033,5,24),new T.MeshBasicMaterial({color:0xcaffff}),count);
  const flecks=new T.InstancedMesh(new T.IcosahedronGeometry(1),new T.MeshBasicMaterial({color:0xbaffff}),count*bubbles);
  const matrix=new T.Matrix4();
  for(const mesh of [fluid,rim,flecks]){
    mesh.boundingSphere=new T.Sphere(new T.Vector3(107,14.8,-3.5),22);
    live.add(mesh);
  }
  flecks.instanceMatrix.setUsage(T.DynamicDrawUsage);
  // Keep a little air under the inlet flange, as in the tank windows.
  const top=17.15,length=5.1;
  let previous=-1;
  const surface=group(live);
  for(const u of w.units){
    part(live,glass,shell,u.x,14.8,-3.5).castShadow=false;
    const disk=part(surface,new T.CircleGeometry(.61,24),0x65fcff,u.x,0,-3.5);
    disk.rotation.x=Math.PI/2;
  }
  bake(surface).castShadow=false;
  return time=>{
    const fill=w.fill;
    if(fill!==previous){
      previous=fill;
      fluid.visible=surface.visible=rim.visible=flecks.visible=fill>0;
      surface.position.y=top-length*fill;
      for(let i=0;i<count;i++){
        const x=w.units[i].x;
        fluid.setMatrixAt(i,matrix.makeScale(1,length*fill,1).setPosition(x,top-length*fill/2,-3.5));
        rim.setMatrixAt(i,matrix.makeRotationX(Math.PI/2).setPosition(x,top,-3.5));
      }
      fluid.instanceMatrix.needsUpdate=rim.instanceMatrix.needsUpdate=true;
    }
    if(!fill)return;
    for(let i=0;i<count*bubbles;i++){
      const phase=i*2.4,t=(i*.619+time*(.25+.036*(i%5)))%1;
      const x=w.units[Math.floor(i/bubbles)].x;
      const r=(.048+.019*(i%4))*Math.min(1,t*10,(1-t)*10,fill*8);
      matrix.makeScale(r,r*1.27,r).setPosition(x+.618*Math.sin(phase)+.036*Math.cos(t*11+phase),
        top-length*fill*(1-t),-3.5+.618*Math.cos(phase));
      flecks.setMatrixAt(i,matrix);
    }
    flecks.instanceMatrix.needsUpdate=true;
  };
}

// One batched arc mesh and one batched spark emitter for the whole hall. No lights
// or scene-wide flash. Keep joints/model positions independent of the transient FX.
function pumpOverloadView(room,w){
  const GROUP=6,MAX=GROUP*24*12,N=GROUP*24;
  const positions=new Float32Array(MAX*3),colors=new Float32Array(MAX*3);
  const specks=new Float32Array(N*3),sparkColors=new Float32Array(N*3);
  const make=(p,c)=>{
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.BufferAttribute(p,3).setUsage(T.DynamicDrawUsage));
    g.setAttribute('color',new T.BufferAttribute(c,3).setUsage(T.DynamicDrawUsage));
    g.setDrawRange(0,0);return g;
  };
  const trails=make(positions,colors),dust=make(specks,sparkColors);
  const mat=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,
    blending:T.AdditiveBlending,side:T.DoubleSide,toneMapped:false,opacity:.8});
  const texels=new Uint8Array(16*16*4);
  for(let j=0;j<16;j++)for(let i=0;i<16;i++){
    const r=Math.hypot(i-7.5,j-7.5)/7.5,k=(j*16+i)*4;
    texels[k]=texels[k+1]=texels[k+2]=255;
    texels[k+3]=Math.round(255*Math.max(0,1-r)**1.65);
  }
  const ember=new T.DataTexture(texels,16,16,T.RGBAFormat);
  ember.magFilter=ember.minFilter=T.LinearFilter;ember.needsUpdate=true;
  const points=new T.PointsMaterial({map:ember,vertexColors:true,transparent:true,size:.152,
    depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,opacity:.92});
  const bolts=new T.Mesh(trails,mat),sparks=new T.Points(dust,points);
  bolts.name='Filter Works branching arcs';sparks.name='Filter Works spark shower';
  bolts.visible=sparks.visible=false;bolts.frustumCulled=sparks.frustumCulled=false;
  room.add(bolts,sparks);
  const R=(n)=>{n=Math.imul(n^n>>>15,0x2c1b3c6d);n=Math.imul(n^n>>>12,0x297a2d39);return ((n^n>>>15)>>>0)/4294967296};
  const sat=x=>Math.max(0,Math.min(1,x));
  const update=(g,n)=>{g.setDrawRange(0,n);g.attributes.position.needsUpdate=g.attributes.color.needsUpdate=true};
  let vertices=0,motes=0,last=-1;
  const point=(a,b,c,k)=>{positions[vertices]=a;colors[vertices++]=k[0];positions[vertices]=b;colors[vertices++]=k[1];positions[vertices]=c;colors[vertices++]=k[2]};
  const ribbon=(a,b,width,col)=>{
    const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],norm=Math.hypot(dx,dy,dz)||1;
    let ux=dy/norm,uy=-dx/norm,uz=0;
    if(Math.abs(dx)+Math.abs(dy)<.35*norm){ux=dz/norm;uy=0;uz=-dx/norm}
    ux*=width;uy*=width;uz*=width;
    point(a[0]+ux,a[1]+uy,a[2]+uz,col);point(a[0]-ux,a[1]-uy,a[2]-uz,col);
    point(b[0]-ux,b[1]-uy,b[2]-uz,col);point(a[0]+ux,a[1]+uy,a[2]+uz,col);
    point(b[0]-ux,b[1]-uy,b[2]-uz,col);point(b[0]+ux,b[1]+uy,b[2]+uz,col);
  };
  return s=>{
    const event=w.surge;
    if(!event||!w.fault||s.cut?.hall!=null){bolts.visible=sparks.visible=false;last=-1;return}
    const age=1.45-w.fault,frame=Math.floor(age*27);
    if(Math.hypot((s.cx-w.units[2].outlet.x)/1.7,(s.cz-w.units[2].outlet.z))>62||Math.abs(s.cy-10)>26){
      bolts.visible=sparks.visible=false;last=-1;return
    }
    if(last!==frame){
      last=frame;vertices=0;
      for(const u of w.units){
        const delay=.032*((u.id-event.id+6)%6),time=age-delay,x=u.x;
        const burst=Math.floor(time*17),seed=burst*829+u.id*413;
        const active=time>=0&&time<.93&&(time<.255||R(seed+1)<sat(1.05-time*.77));
        if(!active)continue;
        const a=[x,9.03,6.05],b=[x+(R(seed+7)-.5)*1.42,9.6+R(seed+9)*1.34,3.48+R(seed+4)*.59];
        let p=a,branch;
        for(let k=1;k<=8;k++){
          const f=k/8,h=Math.sin(Math.PI*f),t=[
            a[0]+(b[0]-a[0])*f+(R(seed+k*13)-.5)*.9*h,
            a[1]+(b[1]-a[1])*f+.26*h+(R(seed+k*17+4)-.5)*.62*h,
            a[2]+(b[2]-a[2])*f+(R(seed+k*19+9)-.5)*.50*h];
          const hot=k<3||k>6;
          ribbon(p,t,hot?.046:.037,hot?[.37,.56,1]:[.08,.28,.82]);
          ribbon(p,t,hot?.019:.014,hot?[1,.98,.87]:[.7,.9,1]);
          p=t;if(k===3||k===5){
            branch=t;
            const side=k===3?-1:1;
            for(let j=1;j<=3;j++){
              const u3=j/3,r=[t[0]+side*u3*(.42+.73*R(seed+k+8)),t[1]+u3*(.7+.35*R(seed+6+j)),t[2]-.47*u3+(R(seed+j*31)-.5)*.28];
              ribbon(branch,r,.022*(1-.21*j),[.21,.55,.98]);ribbon(branch,r,.008,[.59,.82,.97]);branch=r;
            }
          }
        }
      }
      update(trails,vertices/3);
    }
    bolts.visible=trails.drawRange.count>0;
    mat.opacity=.83*sat((1.06-age)/.29);
    motes=0;
    for(const u of w.units)for(let k=0;k<22;k++){
      const seed=u.id*997+k*47,delay=.032*((u.id-event.id+6)%6)+R(seed+2)*.68;
      const t=age-delay,life=.24+.36*R(seed+1);if(t<0||t>life)continue;
      const theta=R(seed+6)*Math.PI*2,v=1.1+R(seed+14)*2.7,hot=k%5===0;
      const x=u.x+(R(seed+7)-.5)*.67,z=k%3===0?3.8:5.9;
      const y=(k%3===0?10.01:9.1)+(1.2+2.4*R(seed+4))*t-6.8*t*t;
      if(y<8.05)continue;
      const lum=(1-t/life)*(.69+.31*R(seed+13));
      specks[motes]=x+Math.cos(theta)*v*t;sparkColors[motes++]=lum*(hot?.68:1);
      specks[motes]=y;sparkColors[motes++]=lum*(hot?.93:.54);
      specks[motes]=z+Math.sin(theta)*v*t;sparkColors[motes++]=lum*(hot?1:.22);
    }
    for(const u of w.units){
      const t=age-.032*((u.id-event.id+6)%6),k=sat(1-t/.54);
      if(t<0||!k)continue;
      const flicker=k*(.65+.35*R(Math.floor(t*37)*887+u.id*511));
      for(const [y,z,warm] of [[9.03,6.05,true],[9.85,3.7,false]]){
        specks[motes]=u.x;sparkColors[motes++]=flicker;
        specks[motes]=y;sparkColors[motes++]=flicker*(warm?.76:.93);
        specks[motes]=z;sparkColors[motes++]=flicker*(warm?.42:1);
      }
    }
    update(dust,motes/3);sparks.visible=motes>0;
  };
}

function* pumpGalleryView(g,live,supply,d,player,scene,finishAsset,baked){
  const w=d.works,O=d.origin+w.site.dx,offsetZ=w.site.dz;
  const steel=0xa4b8c8,ink=0x193754,teal=0x2499af,yellow=0xffbc20,
    ice=0xc7fcff,orange=0xf56432,green=0x3bff9e;
  yield;const sightGlass=coolantSightGlass(live,w);
  yield;const overload=pumpOverloadView(live,w);
  yield;const gates=[],legacy=group(live),cabin=controlCabin(g,live,legacy,w.consoleBay);
  yield;controlFloor(live,w);
  for(const b of d.platforms){
    const x=b.x-O,z=(b.z-offsetZ);
    if(b.kind==='pumpGlass')cabin.pane(b,x,z);
    if(b.kind==='pumpGate'){
      if(b===w.arena)continue; // breachPortal owns the complete fitting
      const gate=group(live,x,20,z);
      box(gate,ink,0,5.5,0,b.w,11,b.d);
      for(let i=0;i<10;i++)box(gate,i%3?steel:yellow,0,.45+i,0,b.w+.04,.62,b.d+.04);
      bake(gate);gates.push([gate,b]);
    }
  }
  yield;cabin.finish();
  // Glazed south exit and the west sash share the cabin's reflective finish.
  yield;const trim=group(g),sashes=[];
  for(const [x,z,width,west] of [[59.25,4,4.5,false],[54,.5,5,true]]){
    const surround=group(trim,x,20,z),sash=group(live,x,20,z);
    if(west)surround.rotation.y=sash.rotation.y=-Math.PI/2;
    for(const side of [-1,1]){
      box(surround,ink,side*(width/2-.09),5.5,0,.18,11,.53);
      box(sash,steel,side*(width/2-.19),2.5,0,.12,5,.15);
    }
    if(!west){
      part(live,new T.PlaneGeometry(width,6),cabin.glass,x,28,z);
      for(const y of [6.18,10.65])box(surround,ink,0,y,0,width,.34,.55);
    }
    box(surround,ink,0,5.18,0,width,.36,.58);
    part(sash,new T.PlaneGeometry(width-.36,4.8),cabin.glass,0,2.5,0);
    for(const y of [.13,4.87])box(sash,ink,0,y,0,width,.26,.35);
    box(sash,west?yellow:steel,0,1.36,0,width-.25,.12,.14);
    bake(sash);bake(surround);sashes.push(sash);
  }
  yield;const L=w.ladder,edge=L.x-O,zL=L.z-offsetZ;
  const rack=group(live,edge-.21,L.y1,zL);
  for(const side of [-1,1]){
    box(rack,yellow,0,-6,side*1.04,.18,12,.16);
  }
  for(let i=0;i<18;i++)box(rack,steel,0,-.23-i*.67,0,.15,.12,2.04);
  box(trim,ink,edge-.09,19.84,zL,.27,.32,2.38);
  const lamp=box(live,green,edge-.26,19.85,zL,.07,.12,1.68);
  bake(trim);bake(rack);
  function serviceDoors(){
    sashes[0].position.y=20+w.door.open*5;
    sashes[1].position.y=20+w.panel*5;
    rack.visible=w.drop>0;rack.scale.y=Math.max(.001,w.drop);
    lamp.visible=L.enabled;
  }
  yield;const compressors=southCompressors(g,live,w,finishAsset);
  // The west ends of both compressor headers terminate at room x=79.
  // Wall kit origin is at the floor behind the return elbows.
  // v0.422 import-first: Enamel.001 and the emissive Amber diffuser both come from the GLB as authored.
  yield;parkAsset('PumpKit',kit=>{
    kit.traverse(m=>{
      if(!m.isMesh)return;
      m.castShadow=false;
    });
    kit.position.set(74,8,30);
    live.add(kit);
  },'0.273.0-dev');
  yield;const hardware=pressureKit(live,finishAsset);
  // The existing wall stays in place behind the optional folded steel lining.
  yield;const wall=pressureKit(live,finishAsset);
  wall.add('FoldedBays',new T.Object3D());
  wall.install('GalleryWall','0.395.0-dev','Gallery lining');
  yield;const ventilation=worksVentilation(finishAsset);
  yield;const updateLine=yield* pressureLineView(g,live,d,hardware,player,ventilation,baked,finishAsset);
  yield;const chaseTick=worksChaseView(live,d,finishAsset,live.userData.capParts);
  // Steel roof trusses above the maintenance aisles. Leave skylights between bays.
  yield;const crown=group(live),bendLamp=group(legacy);
  for(let x=68;x<=152;x+=12){
    for(const y of [30,32])box(x===140&&y===30?crown:g,ink,x,y,4,.32,.32,52);
    for(let j=0;j<13;j++)box(x===140&&j>=1&&j<=5?crown:g,steel,x,31,-20+4*j,.16,.2,4.47).rotation.x=(j%2?1:-1)*.464;
    for(const z of [-21.8,29.7])box(g,steel,x,26,z,.55,12,.55);
    for(const z of [-9,8,22])box(x===140&&z===-9?bendLamp:legacy,ice,x,29.7,z,.84,.18,6);
  }
  // The existing low chord at x=140 passes directly through the clear
  // bend. Keep its exact silhouette outside the short onboard view.
  yield;const chord=bake(crown);
  chord.material.transparent=true;
  for(const z of [-21,3,28])box(g,ink,104,32,z,78,.35,.52);
  for(let x=83;x<135;x+=8){
    box(g,steel,x,14,-5.94,.35,12,.15);
    box(g,ink,x,19.7,-5.8,.52,.62,.4);
  }
  yield;bake(legacy).castShadow=false;
  yield;const panel=cabinetArt(live,legacy,d,finishAsset);
  // Keep the procedural plant separate from moving fixtures and wall surfaces.
  yield;const plant=group(live);
  yield;coolantGallery(g,w,O,plant,hardware);
  yield;hardware.install('PressureKit','0.808.0-dev');
  for(const z of [7.5,12.5])box(g,yellow,104,8.018,z,77,.03,.12);
  const bend=galleryBend(),pumps=[];for(const u of w.units){
    yield;
    const x=u.x;
    let storyboardPower=null;
    const drawCable=supplyView(supply,supply,u,scene,player,{style:'Works',powered:()=>storyboardPower??u.running});
    // Skid, finned motor, coupling, impeller and bolted elbow.
    box(plant,0x8997a0,x,8.28,0,4.6,.56,7);
    box(plant,ink,x,8.68,0,3.5,.24,6.5);
    const axial=(color,z,r,len)=>{rod(plant,color,x,9.72,z,r,len).rotation.x=Math.PI/2};
    axial(teal,1.66,1.04,2.8);axial(steel,3.09,.94,.17);axial(ink,3.2,.8,.1);
    axial(yellow,-.16,.45,.96);axial(teal,-1.57,1.26,1.98);
    for(let j=0;j<14;j++){
      const a=j*Math.PI/7;
      box(plant,0x52bfd0,x+1.03*Math.cos(a),9.72+1.03*Math.sin(a),1.63,.18,.09,2.35).rotation.z=a;
    }
    const rotor=group(live,x,9.72,3.29);
    ventilation.fan(rotor);
    tube(plant,steel,[[x,9.74,-1.7],[x,9.74,-3],[x,10.2,-3.5],[x,12,-3.5]],.69);
    for(const y of [11.4,12,17.6,19.8]){
      rod(plant,steel,x,y,-3.5,1,.26);
      for(let j=0;j<6;j++)rod(plant,ink,x+.84*Math.cos(j*Math.PI/3),y,-3.5+.84*Math.sin(j*Math.PI/3),.07,.39);
    }
    rod(plant,steel,x,18.7,-3.5,.7,2.2);
    // Sight glass with a dark backing and a moving liquid front.
    for(const side of [-1,1]){
      box(g,0xaffbff,x+side*.56,14.8,-3.02,.028,5.38,.032);
      for(let i=0;i<9;i++)box(g,0xc2dce0,x+side*.598,12.61+i*.55,-3.011,i%4?.078:.153,.033,.042);
    }
    box(g,ink,x,14.8,-4.08,1,5.5,.22);
    for(const side of [-1,1])box(g,steel,x+side*.68,14.8,-3.5,.14,5.5,.22);

    part(plant,bend.geo,steel,x,0,0);
    for(const [z,r,h,c] of [[-5.85,.63,.16,steel],[-5.75,.61,.06,ink],[-5.65,.63,.16,steel]])
      rod(plant,c,x,18.49,z,r,h).rotation.x=Math.PI/2;
    // Collector boot on the cabinet plinth at the head of the slot.
    box(g,ink,x,20.135,-14.985,1.02,.27,.09);
    const lamp=ball(live,yellow,x,10.94,2,.3);
    let staged=false;
    pumps.push((t,cut,frame)=>{
      const stagedCable=cut?.hall!=null?openingCableIds.indexOf(u.id):-1;
      storyboardPower=cut?.hall!=null?stagedCable<0||cut.hall<openingDisconnectAt[stagedCable]:null;
      drawCable(1,undefined,undefined,stagedCable>=0,frame);
      const on=storyboardPower??u.running;
      lamp.material=paint(on?green:w.tripped?orange:yellow);
      if(cut?.hall!=null||on)rotor.rotation.z=t*8;
      else if(staged)rotor.rotation.z=0;
      staged=cut?.hall!=null;
      const shock=w.surge?w.fault/1.45:0;
      rotor.position.x=x+.042*shock*Math.sin(70*t+u.id);
      rotor.position.y=9.72+.031*shock*Math.cos(83*t+u.id);
    });
  }
  yield;const plantBake=bake(plant);
  yield;parkAsset('HallPlant',asset=>{
    const skid=asset.getObjectByName('Skid'),tank=asset.getObjectByName('Reservoir');
    if(!skid||!tank||w.units.length!==6||!fitSkid(skid,bend.geo))return;
    finishAsset?.(asset);
    // All six pump axes are defined by the existing cable and fan stations.
    const bank=new T.Group(),matrix=new T.Matrix4();
    bank.name='Filter Works plant';
    skid.updateWorldMatrix(true,true);
    skid.traverse(part=>{
      if(!part.isMesh)return;
      const batch=new T.InstancedMesh(part.geometry,part.material,w.units.length);
      w.units.forEach(({x},i)=>batch.setMatrixAt(i,matrix.makeTranslation(x,0,0).multiply(part.matrixWorld)));
      batch.receiveShadow=true;batch.name='HallPlant '+(part.name||'Skid');bank.add(batch);
    });
    if(!bank.children.length)return;
    const pumpBatches=bank.children.slice();
    bank.add(tank);
    const plantShade=sceneryShadows(bank),placement=new T.Matrix4();
    const bedplate=pumpBatches.find(part=>part.material.name==='Bedplate');
    w.units.forEach(({x},i)=>{
      if(bedplate){
        bedplate.getMatrixAt(i,placement);
        plantShade.mesh(bedplate.geometry,placement,'HallPlant skid');
      }
      // Inset cores on the two surveyed pump axes. Leave the fins,
      // coupling, sight glass and independently animated rotor alone.
      plantShade.rod([x,9.72,.36],[x,9.72,2.96],.9,'HallPlant skid',8);
      plantShade.rod([x,9.72,-2.45],[x,9.72,-.7],1.06,'HallPlant skid',8);
      // Opaque pump risers and collars, not the clear sight-glass span.
      plantShade.rod([x,9.74,-1.7],[x,9.74,-3],.62,'Coolant pipework',10);
      plantShade.rod([x,9.74,-3],[x,10.2,-3.5],.62,'Coolant pipework',10);
      plantShade.rod([x,10.2,-3.5],[x,12,-3.5],.62,'Coolant pipework',10);
      plantShade.rod([x,17.6,-3.5],[x,19.8,-3.5],.64,'Coolant pipework',10);
      bend.shadow(plantShade,x);
      for(const y of [11.4,12,17.6,19.8])plantShade.round(x,y,-3.5,.92,.92,.23,'Coolant pipework',10);
    });
    bank.updateWorldMatrix(true,true);
    tank.traverse(mesh=>{
      if(!mesh.isMesh||mesh.material.transparent||mesh.material.alphaTest)return;
      // The upper header is the actual authored BrushedSteel mesh. Its full
      // silhouette includes the flared tees, end cap, collar and bolt profiles.
      // Cast the genuine metal surface, not the undersized centreline proxies.
      mesh.receiveShadow=true;
      if(mesh.material.name==='BrushedSteel'){
        mesh.name='HallPlant upper coolant manifold';
        mesh.castShadow=true;
        return;
      }
      if(!mesh.castShadow&&['Marine','Lagoon'].includes(mesh.material.name))
        plantShade.mesh(mesh.geometry,mesh.matrixWorld,'HallPlant reservoir');
    });
    plantShade.build();
    live.add(bank);
    for(const batch of pumpBatches)staticInstanceBatch(batch,16);
    retireBakedFallback(plant,plantBake);
  },'0.290.0-dev');
  yield;const arenaTick=worksArenaView(g,live,d,ventilation);
  return (s,eye)=>{
    arenaTick(s.time);chaseTick(s.time,s);
    const cut=s.cut,elapsed=cut?.hall;
    // Integral of the coast-down speed, so rotors never reverse.
    const u=Math.max(0,Math.min(1,((elapsed??0)-1.35)/1.44));
    const clock=elapsed==null?s.time:Math.min(elapsed,1.35)+1.44*(u-u**3+.5*u**4);
    sightGlass(s.time);compressors(clock,elapsed==null?w.online:true);
    updateLine(cut,s.time);
    const pipeAge=w.pipe?.age||0;
    const reveal=T.MathUtils.smoothstep(pipeAge,1.28,1.54)*(1-T.MathUtils.smoothstep(pipeAge,2.12,2.37));
    chord.material.opacity=1-.96*reveal;
    chord.material.depthWrite=!reveal;
    for(const [gate,b] of gates)gate.visible=!b.broken&&!(b===w.arena&&live.userData.forged);
    serviceDoors();
    bendLamp.visible=reveal<.5;
    panel(elapsed==null?(w.online?1:0):1-u,!bendLamp.visible,eye);
    for(const update of pumps)update(clock,cut,s);
    overload(s);
  };
}

// Folded blue steel lining in the same palette as the adjoining GalleryWall.
// All distances are Works-local. The central leaves and the pipe plate share
// the ride cutaway, while the landing piers stay attached to the south wall.
function pressureWallSkin(live,cutaway,site){
  const frame=group(live,site.dx,0,site.dz);
  const navy=0x192f45,steel=0x537590,blue=0x41617e,marine=0x185575,
    pale=0xc6d3df,aqua=0x12babe,cream=0xffebb9,amber=0xffbc20;
  // u runs along a wall, v is the small reveal out from the backing face.
  function face(side,plane,cut=false){
    const host=cut?cutaway:frame,dx=cut?site.dx:0,dz=cut?site.dz:0;
    return (color,u,y,v,width,height,depth)=>side?
      box(host,color,dx+plane+side*v,y,dz+u,depth,height,width):
      box(host,color,dx+u,y,dz+plane-v,width,height,depth);
  }
  function bays(panel,start,end,count,top,grilles){
    const pitch=(end-start)/count;
    panel(navy,(start+end)/2,(top+8)/2,.025,end-start,top-8,.065);
    for(let i=0;i<count;i++){
      const u=start+(i+.5)*pitch;
      panel(blue,u,(top+8)/2,.071,pitch-.39,top-8.24,.055);
      for(let k=-3;k<=3;k++)
        panel(k%2?steel:0x34526d,u+k*(pitch-.55)/7,(top+8)/2,.113,.091,top-8.32,.047);
      for(const y of [9,19.55,30.4]){
        panel(navy,u,y,.146,pitch-.28,.24,.12);
        panel(steel,u,y+.08,.206,pitch-.29,.054,.033);
      }
      panel(aqua,u,13.17,.148,pitch-.26,.79,.049);
      panel(cream,u,13.96,.148,pitch-.26,.79,.049);
      if(grilles.includes(i)){
        const y=26.32,w=pitch*.65;
        panel(navy,u,y,.18,w+.32,2.52,.15);
        panel(0x0b1d2b,u,y,.264,w,2.22,.04);
        for(let j=-2;j<=2;j++)panel(0x7897a5,u,y+j*.41,.314,w-.07,.19,.12);
        panel(steel,u,y+1.27,.25,w+.47,.13,.33);
      }
    }
    for(let i=0;i<=count;i++){
      const u=start+pitch*i;
      panel(navy,u,(top+8)/2,.184,.34,top-8,.36);
      panel(steel,u,(top+8)/2,.376,.16,top-8,.04);
      for(const y of [9,19.55,30.4]){
        panel(marine,u,y,.392,.64,.78,.12);
        for(const sign of [-1,1])panel(pale,u+.18*sign,y,.461,.079,.092,.04);
      }
    }
    panel(navy,(start+end)/2,top-.26,.22,end-start,.52,.48);
  }
  for(const side of [-1,1]){
    const x=164+side,leaf=face(side,x,true),pier=face(side,x);
    bays(leaf,.21,22.91,4,39.96,side<0?[1,2]:[0,3]);
    // Short panels above and below the machined opening. Nothing spans the bore.
    for(const [lo,hi,surface] of [[8,20.4,pier],[25.4,39.96,leaf]]){
      surface(blue,-2.5,(lo+hi)/2,.025,5,hi-lo,.069);
      for(let i=-3;i<=3;i++)surface(steel,-2.5+i*.62,(lo+hi)/2,.082,.092,hi-lo-.14,.073);
      for(const y of [lo+.1,hi-.1])surface(navy,-2.5,y,.124,5,.2,.24);
    }
    for(const [y,c] of [[13.17,aqua],[13.96,cream]])pier(c,-2.5,y,.143,5,.79,.045);
    // Door jambs sit outside the original 6.3-unit clear width.
    for(const u of [23.06,29.84]){
      pier(navy,u,29.98,.12,.46,11.2,.25);
      pier(steel,u,29.98,.267,.3,11.2,.062);
      pier(amber,u,27.32,.31,.17,5.64,.05);
      pier(marine,u,24.82,.31,.47,.63,.11);
    }
    pier(navy,26.45,35.37,.18,7.28,.57,.42);
    pier(steel,26.45,35.63,.38,7.31,.11,.09);
    pier(0xc2fbff,26.45,35.2,.408,3.4,.13,.065);
    if(side>0)bays(pier,23.35,29.55,1,24.47,[]);
  }
  // Boxed header, reveal liners, and the folded edge of the existing sill.
  box(frame,navy,164,35.37,26.45,2.04,.55,6.34);
  for(const z of [23.316,29.584]){
    box(frame,marine,164,29.8,z,2,10.6,.05);
    box(frame,pale,164,28.15,z+(z<26?.038:-.038),1.76,.13,.04);
  }
  // Piston four comes within .20 of the landing, so fold this face
  // to a shallower profile than the full wall ribs.
  const sill=face(-1,159.5);
  const front=(c,u,y,v,w,h,d)=>sill(c,u,y,v*.29,w,h,d*.29);
  bays(front,23.29,29.61,1,24.48,[]);
  front(amber,26.45,24.23,.48,6.6,.14,.05);
  const cheek=face(0,23);
  cheek(navy,161.25,16.23,.055,3.49,16.46,.12);
  for(const x of [159.75,161.25,162.75])cheek(steel,x,16.23,.136,.15,16.46,.08);
  for(const z of [23.56,29.34])box(frame,amber,162.25,24.509,z,5.48,.022,.14);
  // The existing last truss post at x152 stops at y20. Continue the web
  // down to the floor and seat the truss in a bolted cap.
  const south=face(0,30);
  bays(south,145.22,158.78,2,32.98,[0,1]);
  south(blue,161,28.73,.034,3.92,8.47,.078);
  for(let i=-2;i<=2;i++)south(steel,161+i*.69,28.73,.116,.1,8.4,.088);
  for(const y of [30.4,32.7])south(navy,161,y,.138,3.92,.29,.29);
  south(navy,152,14,.305,.59,12,.61);
  south(steel,152,14,.615,.315,12,.06);
  for(const y of [8.5,20,30,32]){
    south(marine,152,y,.406,1.16,.77,.73);
    for(const dir of [-1,1])south(pale,152+dir*.35,y,.79,.11,.14,.06);
  }
  for(const y of [28.7,29.18]){
    for(const x of [148.62,155.38]){
      rod(frame,0xdb8054,x,y,29.58,.095,6.66).rotation.z=Math.PI/2;
      for(const dir of [-1,1])rod(frame,navy,x+dir*2.66,y,29.58,.15,.19).rotation.z=Math.PI/2;
    }
  }
  const fixed=bake(frame,'Pressure hall · fixed return');
  if(fixed?.geometry.attributes.position.count===11628){fixed.userData.fixedDetailIndex=true;indexSmallFixed(fixed);}
}

function* pressureLineView(g,live,d,hardware,player,ventilation,baked,finishAsset){
  const w=d.works,O=d.origin+w.site.dx,offsetZ=w.site.dz;
  const steel=0xa4bacb,ink=0x153650,teal=0x168298,safety=0xffc322,orange=0xf56432,ice=0xc7fcff;
  // Piston fallback geometry is rigid in each anchor's local space. Share
  // guides and matching table dimensions while keeping individual materials.
  let guideTemplate;const tableTemplates=new Map();
  const duplicate=(parent,mesh)=>part(parent,mesh.geometry,mesh.material.clone());
  yield;const heads=w.pistons.map((b,i)=>{
    const x=b.x-O;
    const foot=rod(live,ink,x,8.16,(b.z-offsetZ),2.64,.32);
    hardware.add('Foot',group(live,x,8,b.z-offsetZ),foot);
    const shaft=rod(live,steel,x,8,(b.z-offsetZ),1.48,1);
    const guides=group(live,x,8,(b.z-offsetZ));
    if(guideTemplate)duplicate(guides,guideTemplate);
    else{
      for(const dx of [-2.48,2.48])for(const dz of [-2.48,2.48])
        rod(guides,ink,dx,.5,dz,.16,1);
      guideTemplate=bake(guides);
    }
    hardware.add('Column',guides,guides);
    guides.add(shaft);shaft.position.set(0,.5,0);
    const cap=group(live,x,0,(b.z-offsetZ));
    const key=[b.w,b.d].join('/'),prior=tableTemplates.get(key);
    let table;
    if(prior)table=duplicate(cap,prior);
    else{
      box(cap,teal,0,-.55,0,b.w,.7,b.d);
      box(cap,safety,0,-.1,0,b.w+.02,.2,b.d+.02);
      for(const s of [-1,1])
        clearanceBand(cap,ink,0,-.55,s*(b.d/2+.01),b.w-.48,.44,6).rotation.y=s<0?Math.PI:0;
      const rim=ring(cap,safety,0,.035,0,2.15,.085);rim.rotation.x=Math.PI/2;
      table=bake(cap);tableTemplates.set(key,table);
    }
    hardware.add('Table',cap,table);
    const lamp=rod(cap,0x34ffbe,0,.02,0,1.94,.04);
    return ()=>{
      const height=Math.max(.1,b.h-8.86);
      guides.scale.y=height;
      cap.position.y=b.h;lamp.material=paint(b.warn?0xff4422:0x30d8ad);
    };
  });
  const headAnchors=[];
  yield;const presses=w.jaws.map(b=>{
    const ram=group(live,0,16.6,(b.z-offsetZ));
    box(ram,ink,0,0,0,6,4,3.8);
    box(ram,0xff642d,-b.side*2.69,0,0,.61,4.01,3.81);
    for(const z of [-1,1])for(let j=-2;j<=2;j++)
      box(ram,safety,j*.93,0,z*1.91,.46,3.74,.04).rotation.z=.26;
    rod(ram,steel,b.side*4.7,0,0,.82,3.4).rotation.z=Math.PI/2;
    // The dressing brings its own striking pads in place of the kit's flat block.
    hardware.add('Press',ram,bake(ram),b.side<0,'Impact');
    headAnchors.push({node:ram,flip:b.side<0});
    const tower=box(live,teal,150+b.side*11,13.4,b.z-offsetZ,3.9,10.8,4.8);
    hardware.add('Tower',group(live,150+b.side*11,8,b.z-offsetZ),tower,b.side<0);
    return ()=>{ram.position.x=b.x-O};
  });
  yield;pressCasing(g,w.runway.x-O,w.runway.z-offsetZ);
  yield;const crusherEnv=finishAsset?.existingProbe?.();
  crusherBushings(live,150,w.jaws[0].z-offsetZ,crusherEnv);
  yield;const dressHeads=crusherDressing(live,headAnchors,crusherEnv);
  for(const z of [11.65,16.35])box(g,safety,150,14.63,z,6,.055,.24);
  // The north approach used to have only a painted stripe; the sole
  // signal was beyond the moving jaws. Pair the recessed signal lenses
  // on either side in one mesh, so a waiting runner can see the phase.
  const jawGo=new T.MeshPhongMaterial({color:0x39f596,emissive:0x39f596,emissiveIntensity:.28,shininess:48});
  const jawStop=new T.MeshPhongMaterial({color:0xff3024,emissive:0xff3024,emissiveIntensity:.28,shininess:48});
  const lenses=[11,17].map(z=>new T.BoxGeometry(5,.07,.38).translate(150,14.65,z));
  const signal=part(live,mergeGeometries(lenses),jawGo);
  lenses.forEach(geo=>geo.dispose());
  signal.name='Press lane signal lenses';signal.castShadow=false;
  // Same uniform spline as shortFlumePath. Start the open shell under
  // the intake lip, rather than closing off a horizontal tube with a cap.
  yield;const pts=w.route.map(([x,z,y])=>new T.Vector3(x,y,z));
  pts[0].y=w.mouth.h-.56;
  const curve=new T.CatmullRomCurve3(pts,false,'catmullrom',.5);
  curve.arcLengthDivisions=440;
  const shell=new T.MeshPhongMaterial({color:0x7ae8fa,opacity:.24,transparent:true,depthWrite:false,side:T.DoubleSide,shininess:90});
  yield;const glass=new T.TubeGeometry(curve,192,1.3,32,false);
  part(live,glass,shell).castShadow=false;
  const len=curve.getLength(),axis=new T.Vector3(0,0,1);
  // A larger service main enters through the north lining below the last
  // deck. The reducer seats against the riser, clear of its central bore.
  yield;const feedY=26.92;
  const supply=new T.CatmullRomCurve3([
    [171.8,-6.14],[171.8,-5.35],[171.8,-4.6],
    [171.64,-3.8],[171.185,-3.115],[170.5,-2.66],[169.7,-2.5],
    [169.1,-2.5],[168.5,-2.5]
  ].map(([x,z])=>new T.Vector3(x,feedY,z)));
  const feedLength=supply.getLength();
  function supplyBand(u,r,metal,width){
    const at=supply.getPointAt(u);
    ring(g,metal,at.x,at.y,at.z,r,width).quaternion.setFromUnitVectors(axis,supply.getTangentAt(u));
  }
  // Clamp, gasket and wall anchor. The far end continues inside the wall.
  box(g,ink,171.8,feedY,-5.81,4.14,4.14,.43);
  part(g,new T.RingGeometry(1.45,1.99,40),teal,171.8,feedY,-5.58);
  ring(g,steel,171.8,feedY,-5.57,1.97,.072);
  ring(g,ink,171.8,feedY,-5.52,1.59,.126);
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    rod(g,steel,171.8+1.8*Math.cos(a),feedY+1.8*Math.sin(a),-5.49,.086,.19).rotation.x=Math.PI/2;
  }
  supplyBand(.33,1.58,steel,.095);
  supplyBand(.64,1.58,ink,.112);
  supplyBand(.745,1.41,teal,.12);
  // Trim both translucent skins to the curved saddle instead of putting
  // a flat end cap across the water. Flow samples run from wall to intake.
  const feedStations=new Map();
  function feedSkin(r,seat){
    const geo=new T.TubeGeometry(supply,48,r,32,false),p=geo.attributes.position;
    for(let i=0;i<p.count;i++){
      const u=geo.attributes.uv.getX(i);let station=feedStations.get(u);if(!station){station={at:supply.getPointAt(u),scale:1-.25*T.MathUtils.smoothstep(u,.62,.86)};feedStations.set(u,station)}
      const {at,scale}=station;
      const z=at.z+(p.getZ(i)-at.z)*scale;
      const x=at.x+(p.getX(i)-at.x)*scale;
      const edge=168+Math.sqrt(Math.max(0,seat*seat-(z+2.5)**2));
      p.setXYZ(i,u>.67?Math.max(edge-.014,x):x,feedY+(p.getY(i)-feedY)*scale,z);
    }
    return geo;
  }
  yield;part(live,feedSkin(1.55,1.3),shell).castShadow=false;
  yield;const feedCore=feedSkin(1.43,1.2);
  yield;const collar=(s,metal=steel,t=.094,holder=g)=>{
    const at=curve.getPointAt(s/len),tan=curve.getTangentAt(s/len);
    const band=ring(holder,metal,at.x,at.y,at.z,1.34,t);
    band.quaternion.setFromUnitVectors(axis,tan);
    return band;
  };
  // Equal arc spacing round the knee. Keep the sleeve clear of the wall gland.
  collar(.38,ink,.13);collar(1.57,teal,.11);collar(4.43,teal,.11);collar(7.32);
  const straight=pts[0].y-25.4+2.5*Math.PI/2+3.6;
  for(let k=0;k<=6;k++)collar(straight+3.1*k,k%2?ink:steel,k%2?.15:.094);
  const start=straight+18.6;
  let elbowBand;
  for(let i=1;i<=6;i++){
    const band=collar(start+(len-start)*i/7,steel,.1,i===5?live:g);
    if(i===5)elbowBand=band;
  }
  // Cantilever saddles pick up the three dark collars from the solid
  // north wall. Keep the player-facing half of the tube unobstructed.
  yield;for(const x of [158.8,152.6,146.4]){
    box(g,ink,x,25.54,-5.93,1.19,2.84,.22);
    box(g,teal,x,25.54,-5.79,.85,2.57,.13);
    for(const dir of [-1,1]){
      for(const y of [24.46,26.62])rod(g,steel,x+.32*dir,y,-5.69,.086,.13).rotation.x=Math.PI/2;
      box(g,ink,x+dir*.29,24.55,-4,.115,.26,3.71);
    }
    box(g,steel,x,24.68,-4,.77,.087,3.79);
    box(g,teal,x,25.59,-4.49,.26,.22,Math.hypot(2.56,1.85)).rotation.x=Math.atan2(1.85,2.56);
    box(g,ink,x,24.395,-2.5,.72,.31,.59);
    box(g,safety,x,24.5,-2.17,.65,.14,.09);
  }
  {
    const x=w.mouth.x-O,z=w.mouth.z-offsetZ,top=w.mouth.h;
    ring(g,safety,x,top-.1,z,2.18,.2).rotation.x=Math.PI/2;
    part(g,new T.CylinderGeometry(2.18,1.3,.6,40,1,true),paint(teal),x,top-.3,z);
  }
  yield;let nozzle,rim;
  // OUT: a flared down-facing nozzle with an amber light.
  {
    const x=140,z=-13;
    nozzle=part(live,new T.CylinderGeometry(1.32,1.9,1.1,28,1,true),paint(teal),x,24.7,z);
    rim=ring(live,safety,x,24.15,z,1.9,.14);rim.rotation.x=Math.PI/2;
    // Opaque outlet and rim follow the real moving cap until the authored replacement loads.
    nozzle.castShadow=rim.castShadow=true;
    rod(g,0xffb020,x+1.6,25.6,z,.22,.3);
  }
  yield;const current=transferCurrent(live,curve,w,player,nozzle,rim,shell,elbowBand,feedCore,feedLength);
  live.userData.capParts={nozzle,rim};  // v0.414: the OUT end cap the crawler knocks off (works-chase-view.js)
  // The drain: a big grate flush in the gallery deck over a dark well, yellow-edged, water falling through.
  {
    const dr=d.works.drain,x=dr.x-O;
    box(g,0x0b1d2c,x,20.012,(dr.z-offsetZ),dr.w-.2,.02,dr.d-.2);
    const grate=group(g,x,20,dr.z-offsetZ),cover=group(grate,0,.11,0);grating(cover,dr.w-.3,dr.d-.3,steel);
    for(const [dx,dz,w2,d2] of [[0,-dr.d/2,dr.w,.22],[0,dr.d/2,dr.w,.22],[-dr.w/2,0,.22,dr.d],[dr.w/2,0,.22,dr.d]])box(grate,safety,dx,.06,dz,w2,.08,d2);
    hardware.add('Drain',grate,grate);
  }
  // Grounded crank under piston 4: housings, a big flywheel in a recessed trench, orange
  // counterweight, steel pin and connecting rod up to the piston's crosshead, amber lights.
  yield;const crank=d.works.crank,cx=crank.x-O,cz0=(crank.z-offsetZ),axleY=11;
  box(g,0x0b1d2c,cx,8.02,cz0,4.2,.04,7.4);
  for(const side of [-1,1]){box(g,ink,cx+side*1.6,11,cz0,.8,6,3.2);rod(g,0xffb020,cx+side*1.6,14.15,cz0+1.2,.2,.3)}
  const wheel=group(live,cx,axleY,cz0);
  rod(wheel,steel,0,0,0,2.5,.5).rotation.z=Math.PI/2;
  rod(wheel,ink,0,0,0,.45,3.4).rotation.z=Math.PI/2;
  box(wheel,0xff7a1a,0,-1.45,0,.7,1.4,2.6);
  const pin=rod(wheel,steel,.45,1.9,0,.2,.5);pin.rotation.z=Math.PI/2;
  yield;hardware.add('Drive',wheel,bake(wheel));
  yield;const conrod=part(live,new T.BoxGeometry(.28,.28,1),paint(steel),0,0,0);
  const crossY=()=>d.works.pistons[3].h-1.2;
  const {decks,lifts,line,trench,lower,well,jet,shuttle,vents}=w.perimeter,updates=[];
  const fixed=group(live);
  // The same armoured face takes a dive here and on the west hoist.
  function strikeFace(tier){
    for(const [radius,h,c] of [[1.72,.03,ink],[1.49,.05,safety],[1.24,.07,ink],[.91,.09,orange],[.58,.11,safety]])
      rod(tier,c,0,h,0,radius,.04);
  }
  // A spring-return valve under the corner, with a common header on
  // the near edge of the trench and a pilot line up to the wall ram.
  {
    const b=w.perimeter.turn1,x=b.x-O,z=b.z-offsetZ,y=b.h;
    const spool=group(live,x,y,z);
    const edge=x-trench.w/2+.12,back=shuttle.pivotZ-3.6,h=y-1.94;
    rod(fixed,steel,x,y-1.35,z,.62,2);
    rod(fixed,ink,x,y-2.41,z,.88,1.56);
    for(const dy of [1.84,2.97])rod(fixed,teal,x,y-dy,z,.96,.27);
    rod(spool,orange,0,-.73,0,.84,.36);
    rod(spool,safety,0,-.88,0,.86,.08);
    rod(fixed,orange,edge,h,(z+back)/2,.16,z-back).rotation.x=Math.PI/2;
    for(const end of [z,back]){
      const far=end===z?x:x+2.44;
      rod(fixed,orange,(edge+far)/2,h,end,.16,far-edge).rotation.z=Math.PI/2;
      box(fixed,steel,edge,h,end,.46,.46,.46);
    }
    const top=shuttle.pivotY-.45;
    rod(fixed,orange,x+2.44,(top+h)/2,back,.11,top-h);
    for(const vent of vents){
      const at=vent.z-offsetZ;
      rod(fixed,steel,edge,h,at,.26,.66).rotation.x=Math.PI/2;
      rod(fixed,teal,edge,h+.75,at,.21,1.5);
      box(fixed,ink,edge,h+1.43,at,.52,.23,1.9);
    }
    bake(spool);
    // Four spring indicators in the dark band of the corner strike face.
    // Keep the separate west hoist and the fixed deck bake untouched.
    const pins=Array.from({length:4},(_,i)=>new T.BoxGeometry(.76,.14,.20)
      .translate(0,0,1.06).rotateY(i*Math.PI/2));
    const lens=(color,emissiveIntensity)=>new T.MeshPhongMaterial({color,emissive:color,emissiveIntensity,shininess:48});
    const ready=lens(orange,.16),called=lens(0xffae18,.42);
    const pilot=part(live,mergeGeometries(pins),ready,x,y+.04,z);
    pins.forEach(pin=>pin.dispose());
    pilot.name='Relief valve pilot pins';pilot.castShadow=false;
    const grateClear=v=>!v.warn&&v.jet<=.1;
    updates.push(()=>{
      const t=w.clock-b.reliefAt;
      const stroke=T.MathUtils.smoothstep(Math.min(t/.1,(1.95-t)/.55),0,1);
      spool.position.y=y-.61*stroke;
      // The call latches on impact. The grates bleed on the next line
      // tick and the first starts refilling as the spool seats again.
      pilot.position.y=y+.04+.09*stroke;
      pilot.material=stroke>0&&vents.every(grateClear)?jawGo:shuttle.called?called:ready;
    });
  }
  // Upper floor running gear. Everything hangs off a wall or an overhead
  // shaft, leaving the storey below open.
  function upperGear(b,tier,x,z){
    const D=b.d;
    if(b.rig==='carriage'){
      const mid=(b.from+b.to)/2,run=b.to-b.from+5.4;
      for(const h of [46.44,47.08]){
        box(fixed,ink,192.82,h,mid,.32,.26,run);box(fixed,steel,192.62,h,mid,.12,.14,run);
      }
      for(const s of [-1,1])box(fixed,safety,192.67,46.76,mid+s*run/2,.55,1.09,.19);
      box(tier,teal,2.14,-.75,0,.42,1.08,2.6);
      for(const u of [-1.3,0,1.3])box(tier,ink,.95,-.51,u,2.5,.21,.23);
    }else if(b.rig==='gear'){
      // Level tread on a pin through the rim of the great gear behind it.
      box(tier,teal,0,-.55,D/2-.3,1.7,.62,.56);
      rod(tier,ink,0,-.4,D/2+.2,.36,.95).rotation.x=Math.PI/2;
      rod(tier,safety,0,-.4,D/2-.6,.24,.12).rotation.x=Math.PI/2;
      for(const s of [-1,1])box(tier,ink,s*.95,-.55,-.2,.2,.24,D-.9);
    }else if(b.rig==='west'){
      const primary=b===w.perimeter.drops[0];
      if(primary){
        strikeFace(tier);
        rod(fixed,steel,165.67,53.6,16.775,.09,6.25).rotation.x=Math.PI/2;
      }
      const pulley=rod(fixed,ink,165.67,53.07,z,.55,.42);pulley.rotation.z=Math.PI/2;
      rod(fixed,safety,165.67,53.07,z,.26,.52).rotation.z=Math.PI/2;
      box(fixed,steel,165.32,53.07,z,.8,1.6,1.4);
      const chain=rod(live,steel,165.67,0,z+(primary?.53:-.53),.09,1);
      updates.push(()=>{chain.scale.y=53.3-b.h;chain.position.y=53.07-chain.scale.y/2});
      box(tier,teal,-2.21,-.24,0,.54,.47,1.7);

      for(const s of [-1,1]){
        const u=s*(D/2-.31);
        box(fixed,ink,165.2,(b.hi+b.lo)/2,z+u,.34,b.hi-b.lo+2.4,.39);
        box(fixed,steel,165.4,(b.hi+b.lo)/2,z+u,.08,b.hi-b.lo+2,.15);
        box(tier,safety,-2.2,-.25,u,.55,.62,.58);
        box(tier,ink,-1.1,-.52,u,2.4,.2,.25);
      }
    }else for(const s of [-1,1]){
      const u=s*Math.min(1.7,D/2-.3);
      box(tier,ink,-1.1,-.6,u,3.6,.25,.47);
      box(tier,steel,-1.96,-1.25,u,.24,.24,2.1).rotation.x=0;
      box(tier,teal,-2.75,-1.6,u,.36,2.6,.6);
    }
  }
  // Girder bays, corner plates and polished guide columns. Mesh origins are
  // on the top face so both moving grates track the collision surface.
  yield;for(const b of decks){yield;
    const moving=b===shuttle||lifts.includes(b)||b.rig==='carriage'||b.rig==='gear',x=b.x-O,z=b.z-offsetZ;
    const tier=group(moving?live:fixed,x,b.h,z);
    const W=b.w,rise=b.flight?b.h-trench.h:0,D=rise?Math.hypot(b.run,rise):b.d;
    if(rise){
      const lip=b.d-b.run;
      tier.position.set(x,b.h-rise/2,z+lip/2);
      tier.rotation.x=Math.atan2(rise,b.run);
      box(fixed,steel,x,b.h-.23,z-b.run/2,W,.46,lip);
    }
    if(b===w.perimeter.turn1)strikeFace(tier);
    box(tier,ink,0,-.27,0,W,.38,D);
    // Stop the yellow fascia at the body seam (-.08). Coplanar sides
    // flicker on the carriage and treads as the view turns the corner.
    const fascia=(b.rig==='carriage'||b.rig==='gear') ? .07 : .16;
    box(tier,moving?safety:teal,0,-.01-fascia/2,0,W,fascia,D);
    for(const sign of [-1,1]){
      box(tier,safety,sign*(W/2-.1),-.01,0,.2,.04,D);
      box(tier,safety,0,-.01,sign*(D/2-.1),W-.4,.04,.2);
      box(tier,steel,sign*(W/2-.16),-.3,0,.33,.057,D+.02);
    }
    for(let j=0;j<Math.round(D/.27);j++){
      box(tier,0x25445a,0,-.015,(j+.5)*D/Math.round(D/.27)-D/2,W-.48,.03,.205);
    }
    if(b.rig)upperGear(b,tier,x,z);
    const east=!b.rig&&b.x===line.x&&b.w===line.w,wallDrive=b===shuttle;
    const count=D>10?4:1;
    if(east){
      if(b===shuttle){
        // Twin back-wall links pivot around pins beneath the press deck.
        // Keep the rider side open. A ram between the wall and the lead
        // link telescopes as the cradle approaches the pressure well.
        const y=b.pivotY,q=b.pivotZ,R=b.armLength;
        box(fixed,ink,192.56,y,q,.88,.64,3.6);
        for(const side of [-1,1]){
          const z0=q+side*1.04;
          const arm=group(live,192.18,y,z0);
          box(arm,ink,0,-R/2,0,.29,R,.44);
          box(arm,safety,-.16,-R/2,0,.05,R-.7,.25);
          for(const h of [0,-R]){
            rod(arm,teal,0,h,0,.41,.52).rotation.z=Math.PI/2;
            rod(arm,steel,0,h,0,.2,.62).rotation.z=Math.PI/2;
          }
          bake(arm);updates.push(()=>arm.rotation.x=-b.swing);
          box(tier,ink,1,-.52,side*1.04,2.6,.23,.34);
          box(tier,teal,2,-.23,side*1.04,.49,.8,.46);
        }
        const back=q-3.6,ram=group(live,191.8,y-.45,back);
        box(fixed,teal,192.32,y-.28,back,1.36,.86,.6);
        rod(ram,ink,0,-1.96,0,.23,4.25);
        rod(ram,orange,0,-2,0,.236,3.45);
        const piston=rod(ram,steel,0,0,0,.14,1);
        updates.push(()=>{
          const a=5.4*Math.sin(b.swing)+q-1.04-back,h=5.4*Math.cos(b.swing)-.45;
          ram.rotation.x=-Math.atan2(a,h);
          piston.scale.y=Math.hypot(a,h)-3.95;piston.position.y=-3.95-piston.scale.y/2;
        });
      }else if(moving)for(const sign of [-1,1]){
        const z1=sign*(D/2-.31);
        box(fixed,ink,192.8,(b.hi+b.lo)/2,z+z1,.34,b.hi-b.lo+2,.39);
        box(fixed,steel,192.6,(b.hi+b.lo)/2,z+z1,.08,b.hi-b.lo+1.65,.15);
        box(tier,safety,2.2,-.25,z1,.55,.62,.58);
      }
    }
    for(let j=0;j<count&&!b.rig;j++){
      const v=D*((j+.5)/count-.5);
      for(const sign of [-1,1]){
        const u=sign*(W/2-.47);
        rod(tier,steel,u,.006,v,.075,.026);
        if(moving&&!wallDrive){
          rod(fixed,ink,x+u,(b.lo-1+w.perimeter.pit.floor)/2,z,.34,b.lo-1-w.perimeter.pit.floor);
          rod(fixed,safety,x+u,b.lo-1.2,z,.39,.32);
          const shaft=rod(live,steel,x+u,0,z,.228,1);
          updates.push(()=>{shaft.scale.y=b.h-b.lo+.59;shaft.position.y=b.lo-1.04+shaft.scale.y/2});
        }
      }
      if(!moving){
        const bracket=group(tier,b===w.perimeter.last?1.52:0,-.6,v);
        if(east){
          box(bracket,ink,1.1,0,0,3,.25,.47);
          box(bracket,steel,1.96,-.34,0,1.44,.19,.29).rotation.z=-.52;
          continue;
        }
        bracket.rotation.y=z<0?Math.PI:0;
        const span=3.35-Math.sign(-z)*.12;
        box(bracket,ink,0,0,.44,.51,.34,span+1.44);
        box(bracket,teal,0,-1.65,span-.22,.64,3.6,.37);
        box(bracket,steel,0,-1.55,(span-1.95)/2,.24,.23,Math.hypot(span+1.5,3.1)).rotation.x=Math.atan2(3.1,span+1.5);
      }
    }
    if(moving){
      bake(tier);
      updates.push(b.rig==='gear'?()=>{tier.position.x=b.x-O;tier.position.y=b.h}:b.rig?()=>{tier.position.y=b.h;tier.position.z=b.z-offsetZ}:b===shuttle?()=>{tier.position.z=b.z-offsetZ;tier.position.y=b.h}:()=>tier.position.y=b.h);
    }
  }
  // The great gear that carries the four treads, and the pinion driving it.
  // Both turn in the plane behind the lane, clear of the treads' back edge.
  {
    yield;const q=w.perimeter.wheel,TAU=Math.PI*2,big=24,small=8;
    const cog=(teeth,root,tip,at,size,segments)=>{
      const shape=new T.Shape();
      for(let i=0;i<teeth;i++)for(const [f,r] of [[-.36,root],[-.2,tip],[.2,tip],[.36,root]]){
        const a=(i+f)/teeth*TAU,x=r*Math.cos(a),y=r*Math.sin(a);
        if(i||f>-.36)shape.lineTo(x,y);else shape.moveTo(x,y);
      }
      shape.closePath();
      // Four bores between the pins. Close on the first point exactly.
      for(let i=0;i<4;i++){
        const a=(i+.5)*TAU/4,x=at*Math.cos(a),y=at*Math.sin(a);
        const hole=new T.Path();
        for(let j=0;j<segments;j++){
          const t=TAU/4-j*TAU/segments,u=x+size*Math.cos(t),v=y+size*Math.sin(t);
          if(j)hole.lineTo(u,v);else hole.moveTo(u,v);
        }
        hole.closePath();shape.holes.push(hole);
      }
      // Break the pinion edges inward. The full-width tooth profile and
      // both end planes stay put, including at the mesh with the big wheel.
      if(teeth===small)return new T.ExtrudeGeometry(shape,{depth:.4,
        bevelSegments:1,bevelThickness:.05,bevelSize:.05,bevelOffset:-.05});
      return new T.ExtrudeGeometry(shape,{depth:.5,bevelEnabled:false});
    };
    // Room-facing castings only. The wheel fills their backs. Measure
    // depth from the wheel centre towards the lane (local -Z).
    function boss(parent,x,y,back,front,r,lip,metal,sides=12,face=metal){
      part(parent,new T.CylinderGeometry(lip,r,front-back,sides,1,true),metal,x,y,-(back+front)/2).rotation.x=-Math.PI/2;
      part(parent,new T.CircleGeometry(lip,sides,Math.PI/2),face,x,y,-front).rotation.x=Math.PI;
    }
    // The pins hang .4 under each tread's top, so the axle does too.
    const cy=q.y-.4,main=group(live,q.x,cy,q.z);
    part(main,cog(big,4,4.6,2.1,.95,20),steel,0,0,-.25);
    boss(main,0,0,.25,.31,.95,.88,ink,20);
    boss(main,0,0,.31,.37,.62,.56,safety,16);
    boss(main,0,0,.37,.42,.3,.27,ink);
    // Painted bosses where the tread pins pass through.
    for(let k=0;k<4;k++){
      const a=k*TAU/4;
      boss(main,q.r*Math.cos(a),q.r*Math.sin(a),.25,.3,.58,.5,ink,12,orange);
    }
    bake(main);
    // Pitch radii 4.3 and 1.433, so the centres sit 5.733 apart.
    const lean=50*Math.PI/180,px=q.x+5.733*Math.cos(lean),py=cy+5.733*Math.sin(lean);
    const pinion=group(live,px,py,q.z);
    part(pinion,cog(small,1.1,1.7,.78,.175,10),orange,0,0,-.2);
    boss(pinion,0,0,.25,.29,.52,.44,ink);
    boss(pinion,0,0,.29,.324,.32,.27,steel,6);
    part(pinion,new T.CircleGeometry(.14,6,Math.PI/2),ink,0,0,-.33).rotation.x=Math.PI;
    bake(pinion);
    for(const [x,y,r] of [[q.x,cy,.8],[px,py,.55]]){
      rod(fixed,ink,x,y,29.62,r,.7).rotation.x=Math.PI/2;
      box(fixed,teal,x,y,29.86,r*2.9,r*2.9,.2);
    }
    // Two more brackets under the long sump deck.
    const s=w.perimeter.sump;
    for(const u of [-4,4]){
      box(fixed,ink,s.x-O+u,s.h-.6,27.9,.5,.34,4.1);
      box(fixed,teal,s.x-O+u,s.h-1.7,29.78,.64,2.4,.34);
    }
    // A tooth of the gear always meets a gap in the pinion.
    updates.push(()=>{
      main.rotation.z=q.angle;
      pinion.rotation.z=lean+Math.PI-Math.PI/small+big/small*(lean-q.angle);
    });
  }
  // Pressure well: stainless annulus, six feed slots and a luminous
  // pressure dial. Water follows the launch arc, then breaks into spray.
  yield;for(const [well,jet,lift,across] of [[w.perimeter.well,w.perimeter.jet,18.6,false],
    [w.perimeter.cascade.spout,w.perimeter.cascade.jet,w.perimeter.cascade.lift,true]]){yield;
    const x=well.x-O,z=well.z-offsetZ,y=well.h;
    rod(fixed,ink,x,y-.68,z,1.52,.94,1.2);
    rod(fixed,teal,x,y-.83,z,1.47,.21);
    rod(fixed,steel,x,y+.024,z,1.78,.055);
    rod(fixed,ink,x,y+.059,z,1.62,.046);
    rod(fixed,0x027b9d,x,y+.082,z,1.21,.026);
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6;
      rod(fixed,steel,x+1.505*Math.cos(a),y+.092,z+1.505*Math.sin(a),.063,.045);
      if(i%2===0)box(fixed,ink,x+.74*Math.cos(a),y+.1,z+.74*Math.sin(a),.66,.04,.19).rotation.y=-a;
    }
    const glow=new T.MeshBasicMaterial({color:0x62f6ff});
    const dial=ring(live,glow,x,y+.109,z,1.31,.079);dial.rotation.x=Math.PI/2;
    const strip=across?box(live,glow,x,y-.21,z-2.367,3.2,.24,.05):box(live,glow,x-2.317,y-.21,z,.05,.24,3.8);
    // The shot leaves with him: a hard kick, a rushing core under his boots,
    // then the last of it climbs off the pad, turns over and rains out.
    const outlet=waterOutlet(T,live,{x,y:y+.12,z,axis:[0,1,0],sideA:[1,0,0],sideB:[0,0,1],
      r0:.74,drag:.05,grav:21,life:1.12,span:.44,sag:.42,drops:60,crown:true,mouth:1.08,dome:.34,reach:9});
    const shot={t:9,end:.44,vel:new T.Vector3(0,lift,0)},shots=[shot];
    let shown=true;
    updates.push(()=>{
      const c=jet.charge;shot.t=jet.age;
      glow.color.setRGB(.06+.92*c,.82+.18*c,1);
      if(across)strip.scale.x=.8+2.4*c;else strip.scale.z=.96+2.84*c;
      const active=jet.age<1.56||c>0;
      if(!active){if(shown)outlet.hide();shown=false;return}
      shown=true;outlet.update(w.clock,c>0?c:Math.max(0,1-Math.max(0,jet.age-.3)/.3)*(jet.age<.6?1:0),shots);
    });
  }
  // Crossing jets. Shut and dark at rest. Pressure crowds the mouth as he
  // comes up to one, then it fires across his path and lets go of the water.
  yield;const flow=w.perimeter.cascade.flow;
  yield;for(const s of w.perimeter.cascade.streams){yield;
    const turn=Math.atan2(s.dx,s.dz),glow=new T.MeshBasicMaterial({color:0x62f6ff});
    const head=group(fixed,s.x,s.y,s.z);head.rotation.y=turn;
    for(const [c,v,r,h] of [[ink,-.78,.6,.5],[teal,-.4,.72,.36],[safety,-.2,.66,.12],[steel,-.07,.56,.2]])
      rod(head,c,0,0,v,r,h).rotation.x=Math.PI/2;
    for(let i=0;i<6;i++){const a=i*Math.PI/3;rod(head,steel,.63*Math.cos(a),.63*Math.sin(a),-.2,.055,.2).rotation.x=Math.PI/2}
    const mouth=group(live,s.x,s.y,s.z);mouth.rotation.y=turn;
    ring(mouth,glow,0,0,.05,.55,.075);
    if(s.dx){
      // Feed main and brace, back to the south wall clear of the chains.
      const u=s.x+.75;
      rod(fixed,teal,u,s.y,28.2,.27,3.7).rotation.x=Math.PI/2;
      rod(fixed,steel,u,s.y,29.86,.52,.2).rotation.x=Math.PI/2;
      rod(fixed,safety,u,s.y,27.5,.31,.16).rotation.x=Math.PI/2;
      box(fixed,ink,u,s.y-.62,28.6,.2,.2,2.9).rotation.x=.4;
    }else box(fixed,ink,s.x,s.y,29.9,1.9,1.9,.16);
    const outlet=waterOutlet(T,live,{x:s.x,y:s.y,z:s.z,axis:[s.dx,0,s.dz],sideA:[-s.dz,0,s.dx],sideB:[0,1,0],
      r0:.58,drag:flow.drag,grav:flow.grav,life:flow.life,slugs:2,drops:44,mouth:.5,dome:.36,reach:7.5});
    const shots=s.slugs.map(()=>({t:9,end:0,vel:new T.Vector3()}));
    let shown=true;
    updates.push(()=>{
      const active=player.y>37&&(s.prime>0||s.slugs.some(q=>q.t<q.end+flow.life));
      if(!active){if(shown){outlet.hide();glow.color.setRGB(.035,.2,.27)}shown=false;return}
      shown=true;
      const k=s.prime;glow.color.setRGB(.035+.88*k*k,.2+.8*k,.27+.73*k);
      s.slugs.forEach((q,i)=>{
        const o=shots[i];o.t=q.t;o.end=q.end;
        o.vel.set(s.dx-s.dz*q.lat,q.up,s.dz+s.dx*q.lat).multiplyScalar(flow.speed);
      });
      outlet.update(w.clock,k,shots);
    });
  }
  // Each bank is one instanced draw. Overlapping soft lobes expand and
  // drift out of phase. A shallow amber hiss precedes the full white plume.
  yield;const clear=paint(0x39edb4),charging=paint(0xffae18),hot=paint(0xff4122);
  const cloud=new T.PlaneGeometry(1,1);
  function vaporBank(){
    const material=new T.ShaderMaterial({
      transparent:true,depthWrite:false,
      uniforms:{clock:{value:0},power:{value:0},warning:{value:0}},
      vertexShader:`
        uniform float clock,power,warning;
        varying vec2 v;
        varying float phase,density,warm;
        void main(){
          float i=instanceMatrix[3].x;
          // Puffs are born throughout the open-valve interval. Their own
          // age, not the live jet strength, controls height, spread and fade.
          // The last puff therefore continues upward after the valve shuts.
          float emission=2.65+.96*(i+.5)/24.;
          float born=emission+3.7*floor((clock-emission)/3.7);
          float age=clock-born;
          float life=1.27+.18*sin(i*3.71);
          float f=clamp(age/life,0.,1.);
          float a=clock*1.6+i*2.4;
          float opacity=born>=0.?smoothstep(0.,.095,age)*(1.-smoothstep(.53*life,life,age)):0.;
          float width=.52+1.03*f;
          float y=2.85*age;
          float drift=f;
          warm=.12*(1.-f);
          if(warning>.5&&opacity<=.001){
            // A low, brief amber breath from the warming nozzle.
            float w=fract(clock*2.4+i*.618);
            y=.32*w;drift=w*.22;width=.32+.43*w;
            opacity=.32*(1.-w);warm=.88;
          }
          vec3 p=vec3((mod(i,3.)-1.)*1.22+.48*drift*sin(a),
            y,.65*sin(i*5.)+.44*drift*cos(2.*a));
          vec4 center=modelViewMatrix*vec4(p,1.);
          center.xy+=position.xy*vec2(width,width*(1.+.25*f));
          gl_Position=projectionMatrix*center;
          phase=a+f*4.;v=uv*2.-1.;
          density=opacity*.82;
        }`,
      fragmentShader:`
        varying vec2 v;
        varying float phase,density,warm;
        void main(){
          vec2 q=v+.135*sin(v.yx*5.+phase)+.062*cos(v*10.-phase*1.7);
          float r=dot(q,q);
          float opacity=(1.-smoothstep(.03,.92,r))*(1.-smoothstep(.7,1.,dot(v,v)));
          float l=.82+.12*v.y-.17*r+.055*sin(phase+4.*v.x);
          vec3 col=mix(vec3(l,l,l+.012),vec3(1.,.59,.24),min(1.,warm)*.5);
          gl_FragColor=vec4(col,opacity*density);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    });
    const steam=new T.InstancedMesh(cloud,material,24);
    const index=new T.Matrix4();
    for(let i=0;i<steam.count;i++)steam.setMatrixAt(i,index.makeTranslation(i,0,0));
    steam.boundingSphere=new T.Sphere(new T.Vector3(0,2.05,0),4.25);
    return steam;
  }
  yield;for(const vent of vents){yield;
    const z=vent.z-offsetZ,y=trench.h,x=trench.x-O;
    const bar=box(live,clear,x-.065,y+.035,z,4.53,.035,1.96);
    const edge=box(live,clear,x-2.32,y-.21,z,.06,.26,1.96);
    for(let j=-3;j<=3;j++){
      const u=.605*j;
      box(fixed,ink,x+u,y+.069,z,.49,.046,1.7);
      for(const side of [-1,1]){
        const v=side*.43;
        rod(fixed,steel,x+u,y+.1,z+v,.19,.06);
        rod(fixed,ink,x+u,y+.134,z+v,.132,.018);
      }
    }
    const steam=vaporBank();
    steam.position.set(x,y+.08,z);live.add(steam);
    updates.push(()=>{
      const active=vent.jet>.1;
      bar.material=edge.material=active?hot:vent.warn?charging:clear;
      const clock=vent.clock,cycle=clock%3.7;
      steam.visible=vent.warn||cycle>=2.65||clock>=3.7&&cycle<1.45;
      if(steam.visible){
        const u=steam.material.uniforms;
        u.clock.value=clock;
        u.power.value=vent.jet;u.warning.value=vent.warn?1:0;
      }
    });
  }
  yield;updates.push(worksPitView(live,w,vaporBank,player,O));
  // The bare lining is 79344 corners before the service plant and rail seats.
  // A band rather than one count; the indexer itself stops at 100000.
  yield;const upperWall=yield* worksUpperWallSteps(live);if(upperWall?.geometry.attributes.position.count>=79344)indexStaticStone(upperWall);
  // Upper floor fixtures: ram rod housings, the scrape beams, the bulkhead
  // beside the lift, strip lamps and the open roof trusses.
  {
    yield;const {beams,duct,pressLink}=w.perimeter;
    // The second obstacle hangs from the ceiling. The bright collar is a
    // full-width round roller with the same boot clearance as the baffle.
    const u=duct.z-offsetZ,m=duct.x-O,end=m-duct.w/2;
    box(fixed,ink,m,53.14,u,duct.w,7.72,.8);
    for(const s of [-1,1]){
      box(fixed,teal,m,53.24,u+s*.41,duct.w-.1,7.28,.12);
      for(let j=0;j<5;j++)box(fixed,steel,m,50.1+j*1.5,u+s*.49,duct.w,.12,.1);
    }
    rod(fixed,ink,m,49.29,u,.57,duct.w).rotation.z=Math.PI/2;
    for(let j=-2;j<=2;j++)rod(fixed,safety,m+j*.67,49.29,u,.578,.31).rotation.z=Math.PI/2;
    for(let j=0;j<6;j++)box(fixed,j%2?safety:ink,end-.02,49.98+j*.4,u,.09,.39,.78).rotation.x=.28;
    rod(fixed,safety,end,49.29,u,.44,.12).rotation.z=Math.PI/2;
    rod(fixed,ink,end-.09,49.29,u,.27,.1).rotation.z=Math.PI/2;
    // A cleated upper face only. The pressure-well run-in stays smooth.
    for(let j=0;j<8;j++){
      box(fixed,ink,190.35,28.19+j*.58,23.794,4.4,.54,.05);
      for(let k=-2;k<=2;k++)box(fixed,ice,190.35+k*.86,28.19+j*.58,23.75,.84,.16,.06).rotation.z=.28;
    }
    const door=group(live,168,57,pressLink.seal.z-offsetZ);
    box(door,ink,0,-9,0,5,18,.26);
    for(let j=0;j<20;j++)box(door,0x38748a,0,-.45-j*.9,0,4.9,.78,.38);
    box(door,safety,0,-17.76,0,5,.48,.46);
    for(let j=0;j<16;j++)box(door,j%2?ink:safety,2.51,-.62-j*1.1,0,.045,.84,.43);
    bake(door);updates.push(()=>door.scale.y=pressLink.seal.thickness/18);
    box(fixed,ink,168,57,16.72,6,.76,1);
    box(fixed,teal,165.26,48,16.72,.45,18,.92);
    for(const b of w.rams){
      const z=b.z-offsetZ;
      box(fixed,ink,190.35,39.6,z,2.2,3.2,2.2);
      box(fixed,teal,190.35,40.9,z,2.26,.3,2.26);
      box(fixed,safety,190.35,38.4,z,2.26,.24,2.26);
    }
    // Bulkhead behind the second ram. Plated faces, a rolled yellow lip and
    // striping on the end that the side view sees.
    {
      const b=w.perimeter.bulkhead,x=b.x-O,z=b.z-offsetZ,foot=line.h,H=b.h-foot;
      box(fixed,ink,x,foot+H/2-.05,z,b.w,H-.1,b.d);
      for(const s of [-1,1])for(let j=0;j<3;j++){
        const y=foot+.35+(j+.5)*(H-.7)/3;
        box(fixed,0x58738a,x,y,z+s*(b.d/2+.02),b.w-.3,(H-.7)/3-.12,.05);
        for(const u of [-1.9,1.9])rod(fixed,steel,x+u,y,z+s*(b.d/2+.05),.08,.05).rotation.x=Math.PI/2;
      }
      box(fixed,safety,x,b.h-.1,z,b.w+.04,.2,b.d+.04);
      const n=8,step=(H-.2)/n;
      for(let j=0;j<n;j++)box(fixed,j%2?safety:ink,x-b.w/2-.03,foot+(j+.5)*step,z,.06,step-.03,b.d-.04);
    }
    for(const b of beams){
      const z=b.z-offsetZ,x=b.x-O;
      box(fixed,ink,192.72,48.1,z,.5,1.9,1.3);
      for(const s of [-1,1])
        clearanceBand(fixed,safety,x-.26,47.98,z+s*(b.d/2+.01),b.w-.84,.46,5).rotation.y=s<0?Math.PI:0;
      box(fixed,safety,x,48.36,z,4.9,.03,.5);
      box(fixed,safety,188,47.98,z,.04,.68,.5);
    }
    box(fixed,ink,174.75,45,-.07,.56,30,.06);
    for(let y=30.1;y<59.5;y+=2.75)for(const s of [-1,1])for(const v of [-3.67,-1.33])
      box(fixed,0x58738a,174.75+s*.265,y+1.31,v,.05,2.62,2.24);
    for(let k=-9;k<=9;k+=6)for(const z of [-5.75,29.75]){
      box(fixed,ink,179+k,56,z,2.65,.54,.38);
      box(fixed,0xc2fbff,179+k,56,z-Math.sign(z)*.22,2.34,.25,.085);
    }
    for(let z=-3;z<30;z+=6)for(const x of [165.25,192.75]){
      box(fixed,ink,x,56,z,.38,.54,2.65);
      box(fixed,0xc2fbff,x+(x<179?.22:-.22),56,z,.085,.25,2.34);
    }
    for(const z of [0,8,16,24]){
      box(fixed,ink,179,61.6,z,28,.42,.42);box(fixed,ink,179,60.1,z,28,.3,.3);
      for(let k=0;k<8;k++)box(fixed,steel,167+k*3.43,60.85,z,.18,2.2,.18).rotation.z=k%2?.95:-.95;
    }
  }
  // Intake shaft: the hanging baffle, its skid floor and the express lift.
  {
    yield;const {baffle,pocket,hoist,express}=w.perimeter,x=baffle.x-O,z=baffle.z-offsetZ,D=baffle.d;
    // Plate on a rib frame, hung off the north wall. The roller at its foot
    // is exactly the collision edge, so the gap drawn is the gap to slide.
    box(fixed,ink,x,(baffle.base+.3+baffle.h)/2,z,.44,baffle.h-baffle.base-.3,D-.1);
    for(let y=24.1;y<baffle.h-.5;y+=2.45){
      box(fixed,teal,x,y+1.12,z,.54,2.1,D-.62);
      for(const side of [-1,1])for(const v of [-1.85,1.85])for(const h of [.3,1.94])
        rod(fixed,steel,x+side*.28,y+h,z+v,.075,.05).rotation.z=Math.PI/2;
    }
    box(fixed,steel,x,baffle.h,z,.6,.16,D);
    const roller=rod(fixed,ink,x,baffle.base+.25,z,.25,D);roller.rotation.x=Math.PI/2;
    for(const v of [-1.6,-.55,.55,1.6]){
      const band=rod(fixed,safety,x,baffle.base+.25,z+v,.256,.42);band.rotation.x=Math.PI/2;
    }
    box(fixed,steel,x,baffle.base+.58,z,.58,.12,D);
    // Clearance striping on both faces and on the end the side view sees.
    for(const side of [-1,1]){
      box(fixed,ink,x+side*.23,22.5,z,.08,3.1,D);
      clearanceBand(fixed,safety,x+side*.28,21.58,z,D-.42,.84,5).rotation.y=side*Math.PI/2;
    }
    box(fixed,ink,x,22.5,z+D/2,.56,3.1,.08);
    clearanceBand(fixed,safety,x,22.5,z+D/2+.05,2.78,.38,4).rotation.z=Math.PI/2;
    for(const y of [24.6,29.5,33.2]){
      box(fixed,ink,x,y,-5.45,.72,.5,1.15);
      box(fixed,steel,x,y,-5.86,1.24,.92,.14);
    }
    const lamp=box(live,paint(0xffae18),x,24.11,z,.62,.13,D-.3);lamp.castShadow=false;
    // A polished run through the gap, worn between two rubber kerbs.
    box(fixed,0x8fa6b8,183.2,pocket.h+.012,z,6.7,.024,2.5);
    for(let j=-10;j<=10;j++)box(fixed,0x71899c,183.2+j*.31,pocket.h+.027,z,.05,.012,2.36);
    for(const v of [-1.36,1.36])box(fixed,ink,183.2,pocket.h+.03,z+v,6.7,.06,.17);
    // Shaft ends: pads at sliding height and a lit head on each return.
    for(const [u,side,top] of [[174.75,1,29.9],[187.95,-1,27]]){
      box(fixed,ink,u,(18.6+top)/2,z+D/2+.03,.56,top-18.6,.06);
      box(fixed,safety,u,pocket.h+1.1,z+D/2+.07,.34,1.9,.03);
      // Riveted plates between ink joints, like the switchback end stops.
      for(const face of [-1,1])for(let y=18.75;y<top-.4;y+=2.75){
        const h=Math.min(2.62,top-.1-y);
        for(const v of [-1.17,1.17]){
          box(fixed,0x58738a,u+face*.265,y+h/2,z+v,.05,h,2.24);
          for(const a of [-.86,.86])for(const b of [.28,h-.28])
            rod(fixed,steel,u+face*.295,y+b,z+v+a,.06,.03).rotation.z=Math.PI/2;
        }
      }
      if(side<0)for(const y of [.55,1.25])box(fixed,ink,u+side*.29,pocket.h+y,z,.1,.44,D-.5);
    }
    // Lift mast on the wall. Two channels, a rack between them and sprung
    // stops that meet the yoke at the top of the stroke.
    const cx=hoist.x-O,mast=group(live,cx,0,-5.32);
    for(const u of [-1.55,1.55]){
      box(fixed,ink,cx+u,32.85,-5.55,.5,29.1,.72);
      box(fixed,steel,cx+u,32.85,-5.16,.17,28.7,.1);
      box(fixed,safety,cx+u,46.7,-5.2,.62,.9,.7);
      rod(fixed,ink,cx+u,46.12,-4.98,.2,.34);
    }
    box(fixed,ink,cx,32.85,-5.78,2.6,29.1,.18);
    for(let y=19;y<46.5;y+=.5)box(fixed,0x5f7789,cx,y,-5.65,.62,.19,.13);
    for(const y of [19.6,25.2,31.2,38.4,45.7])box(fixed,teal,cx,y,-5.68,2.5,.34,.16);
    for(const u of [-1.55,1.55]){
      box(mast,teal,u,-.2,.35,.72,1.05,.5);
      box(mast,ink,u,-.62,.95,.34,.3,1.3);
      for(const h of [-.52,.14])rod(mast,steel,u,h,.64,.15,.09).rotation.x=Math.PI/2;
    }
    box(mast,ink,0,-.3,.3,2.6,.42,.3);
    const drum=rod(mast,safety,0,-.3,.34,.36,1.1);drum.rotation.z=Math.PI/2;
    bake(mast);
    // The boarding ring fills while he stands on it, like the pressure well.
    const glow=new T.MeshBasicMaterial({color:0x62f6ff});
    const dial=ring(live,glow,cx,0,z,1.2,.07);dial.rotation.x=Math.PI/2;
    const strip=box(live,glow,cx,0,z+hoist.d/2+.015,1,.16,.04);
    dial.castShadow=strip.castShadow=false;
    updates.push(()=>{
      const c=express.phase==='ready'?express.charge:express.phase==='return'?0:1;
      const wait=express.phase==='return';
      mast.position.y=hoist.h;dial.position.y=hoist.h+.05;strip.position.y=hoist.h-.24;
      strip.scale.x=.5+3*c;
      glow.color.setRGB(wait?1:.06+.92*c,wait?.45:.82+.18*c,wait?.08:1);
    });
  }
  // Climbing shaft: a hung panel and a wall pier. Pale cleats on dark rubber
  // mark the two grip faces, including the shaft-side upper cap.
  {
    yield;const {shaft,shelf}=w.perimeter,{pier,panel,back,lip}=shaft,z=pier.z-offsetZ,D=pier.d,front=z-D/2;
    const rubber=0x20303d,cleat=0xd3e5e4,plate=0x58738a,wall=30;
    const face=(x,sign,y0,y1,depth)=>{
      box(fixed,rubber,x+sign*.01,(y0+y1)/2,z,.05,y1-y0,depth-.06);
      const n=Math.round((y1-y0)/.44),gap=(y1-y0)/n;
      for(let i=0;i<n;i++){
        const y=y0+(i+.5)*gap;
        for(const v of [-.25,.25])box(fixed,cleat,x+sign*.055,y,z+v*(depth-.1),.075,.15,depth*.47);
        // Each cleat wraps the near edge, so the pair reads side on.
        box(fixed,cleat,x-sign*.1,y,z-depth/2-.045,.3,.15,.09);
      }
    };
    // Pier: a plated box column on two wall brackets, topped with deck grating.
    const px=pier.x-O,base=pier.h-pier.thickness;
    box(fixed,ink,px,(base+pier.h-.1)/2,z,pier.w-.04,pier.h-.1-base,D-.04);
    const course=(shaft.cap-.08-base)/3;for(let j=0;j<3;j++){
      const h=course-.12,y=base+.12+j*course;
      box(fixed,teal,px+.2,y+h/2,front-.02,pier.w-.7,h,.06);
      for(const u of [-.42,.82])for(const v of [.2,h-.2])rod(fixed,steel,px+u,y+v,front-.06,.065,.04).rotation.x=Math.PI/2;
      for(const v of [-1.17,1.17])box(fixed,plate,px+pier.w/2,y+h/2,z+v,.05,h,2.2);
    }
    face(shaft.x1,-1,shelf.h+.18,shaft.cap-.06,D);
    // Rolled steel cap, .08 proud of the cleated face like its collision.
    box(fixed,steel,lip.x-O,(shaft.cap+lip.h)/2-.03,z,lip.w,lip.h-shaft.cap-.06,D+.06);
    const roll=rod(fixed,steel,lip.x-O-.05,shaft.cap+.14,z,.14,D+.06);roll.rotation.x=Math.PI/2;
    face(lip.x-O-lip.w/2,-1,shaft.cap+.25,lip.h-.08,D);
    box(fixed,teal,px,pier.h-.08,z,pier.w,.14,D);
    for(let j=0;j<17;j++)box(fixed,0x25445a,px+.17,pier.h-.012,z-D/2+(j+.5)*D/17,pier.w-.74,.03,.2);
    for(const sign of [-1,1])box(fixed,safety,px+.1,pier.h-.008,z+sign*(D/2-.1),pier.w-.3,.03,.2);
    box(fixed,safety,px+pier.w/2-.1,pier.h-.008,z,.2,.03,D);
    for(const y of [base+.7,pier.h-1.3]){
      box(fixed,ink,px,y,(z+D/2+wall)/2,1.5,.6,wall-z-D/2+.1);
      box(fixed,steel,px,y,wall-.1,2.1,1.05,.16);
    }
    box(fixed,ink,px,base-.05,z,pier.w+.1,.26,D+.02);
    // Panel: ribbed plate carried by three wall arms, open below to duck under.
    const low=panel.h-panel.thickness,x0=back.x-O-back.w/2,x1=shaft.x0,cx=(x0+x1)/2,W=x1-x0,H=panel.h-low,PD=panel.d;
    box(fixed,ink,cx,low+H/2+.15,z,W-.04,H-.3,PD-.04);
    for(let y=low+.5;y<panel.h-.4;y+=2.45){
      const h=Math.min(2.33,panel.h-.1-y);
      box(fixed,plate,x0-.005,y+h/2,z,.05,h,PD-.5);
      box(fixed,teal,cx-.14,y+h/2,z-PD/2-.01,W-.36,h,.05);
      for(const v of [-1.9,1.9])for(const u of [.25,h-.25])rod(fixed,steel,x0-.03,y+u,z+v,.07,.05).rotation.z=Math.PI/2;
    }
    face(x1,1,low+.42,26.6,PD);
    box(fixed,plate,x1+.005,(26.65+panel.h)/2,z,.05,panel.h-26.7,PD-.2);
    // A rounded lower lip at the exact clearance height.
    const bumper=rod(fixed,ink,cx,low+.2,z,.2,PD);bumper.rotation.x=Math.PI/2;
    box(fixed,safety,cx,low+.32,z-PD/2-.03,W+.02,.2,.06);
    box(fixed,steel,cx,panel.h,z,W+.1,.16,PD);
    for(const y of [21.4,26.4,31.6]){
      box(fixed,ink,cx,y,(z+PD/2+wall)/2,.62,.5,wall-z-PD/2+.1);
      box(fixed,steel,cx,y,wall-.1,1.3,1,.16);
    }
  }
  // A continuous service chase around the room, with lit inspection bays.
  yield;for(const [x,z,a] of [[179,30,Math.PI],[193,12,-Math.PI/2],[179,-6,0]]){yield;
    const bay=group(fixed,x,0,z);bay.rotation.y=a;
    const length=x===193?35.7:27.5;
    for(const y of [17,17.65,36.8])rod(bay,y===17?safety:ink,0,y,.29,.19,length).rotation.z=Math.PI/2;
    if(x!==193){
      const y=z<0?32.75:29.25;
      for(const h of [y,y+.54]){
        rod(bay,h===y?teal:steel,0,h,.65,.185,27.92).rotation.z=Math.PI/2;
        for(let k=-12;k<=12;k+=6)rod(bay,ink,k,h,.65,.237,.28).rotation.z=Math.PI/2;
      }
    }
    for(let i=-12;i<=12;i+=6){
      box(bay,ink,i,23.8,.14,.5,31,.32);
      box(bay,teal,i,23.8,.32,.28,31,.1);
      for(const y of [18.4,35.5]){
        box(bay,ink,i,y,.43,2.65,.54,.38);
        box(bay,0xc2fbff,i,y,.65,2.34,.25,.085);
      }
    }
  }

  yield;ventilation.service(live);
  // Keep the static brackets in the room batch.
  yield;fixed.updateMatrixWorld(true);
  const pieces=[];fixed.traverse(m=>{if(m.isMesh)pieces.push(m)});
  let attached=0;for(const mesh of pieces){if((attached++&15)===0)yield;fixed.attach(mesh)}
  yield;const lineBake=bake(fixed);
  if(lineBake){
    // The expanded fixed pressure room has the same immutable ownership as
    // the older bake. Admit its exact authored size to the sliced indexer.
    // A band rather than one count: the gear, bulkhead and sump moved it.
    const n=lineBake.geometry.attributes.position.count,room=n>140000&&n<=158000;
    if(baked&&n===154812)lineBake.userData.parkSunRoom=true;
    if(room||n===130620)tightStaticFrustum(lineBake);
    indexStaticStone(lineBake,room?158000:n===130620?135000:100000);
  }
  // The second ram carries him. A thin head with a grated tread, hung from two
  // posts at the back so nothing stands where he rides. Its lit edge is red
  // from the shake to the slam, green while it rests on the deck.
  const rideRam=b=>{
    const x=b.x-O,z=b.z-offsetZ,W=b.w,D=b.d,T1=b.thickness,back=W/2-.28;
    const head=group(live,x,0,z);
    box(head,ink,0,T1/2,0,W,T1-.1,D);
    box(head,orange,0,.05,0,W-.1,.1,D-.1);
    box(head,safety,0,T1-.09,0,W,.16,D);
    for(let j=0;j<11;j++)box(head,0x25445a,0,T1-.015,(j+.5)*D/11-D/2,W-.48,.03,.2);
    clearanceBand(head,safety,0,T1*.46,D/2+.01,W-.56,.42,5);
    for(const s of [-1,1])box(head,teal,back,T1+.22,s*1.05,.5,.44,.6);
    bake(head);
    const posts=[-1,1].map(s=>{
      rod(g,ink,x+back,36.62,z+s*1.05,.36,.36);
      return rod(live,steel,x+back,0,z+s*1.05,.2,1);
    });
    box(g,ink,x,37.45,z,5.3,1.3,3.4);
    box(g,teal,x,36.84,z,4.85,.27,3.1);
    const stripe=box(live,safety,x,b.lo+.022,z,W,.022,D);
    const go=paint(0x32edaf),hot=paint(0xff3024),idle=paint(0xffb020);
    const edge=box(live,idle,x-W/2-.03,0,z,.06,.2,D-.2);
    const beacon=box(live,idle,x-2.31,b.lo-.15,z,.065,.24,2.9);
    return ()=>{
      head.position.y=b.h-b.thickness;edge.position.y=b.h-.32;
      for(const post of posts){post.scale.y=36.8-b.h;post.position.y=(36.8+b.h)/2}
      stripe.visible=b.warn;
      edge.material=beacon.material=b.warn?hot:b.board?go:idle;
    };
  };
  yield;const rams=w.rams.map(b=>{
    if(b.ride)return rideRam(b);
    const ram=group(live,b.x-O,0,(b.z-offsetZ));
    ram.rotation.y=-Math.PI/2;
    ram.scale.z=b.w/3;
    const stripe=box(live,0xffc322,b.x,b.lo+.022,b.z-offsetZ,b.w,.022,b.d);
    stripe.position.x=b.x-O;
    const light=paint(0x32edaf);
    const beacon=box(live,light,b.x-O-2.31,b.lo-.15,b.z-offsetZ,.065,.24,2.9);
    const z=b.z-offsetZ;
    box(g,ink,b.x-O,37.45,z,5.3,1.3,3.4);
    box(g,teal,b.x-O,36.84,z,4.85,.27,3.1);
    rod(g,steel,b.x-O,36.6,z,.85,.4);
    rod(ram,steel,0,6.15,0,.37,5.6);
    box(ram,ink,0,1,0,b.d,2,3);
    clearanceBand(ram,safety,0,.52,1.51,b.d-.36,.54,3);
    box(ram,0xff642d,0,.05,0,b.w-.1,.1,b.d-.1);
    rod(ram,steel,0,4,0,.45,6);
    hardware.add('Ram',ram,bake(ram));
    const lamp=rod(ram,0xffb020,0,2.2,b.d/2+.1,.24,.2);lamp.rotation.x=Math.PI/2;
    return ()=>{
      ram.position.y=b.h-b.thickness;
      stripe.visible=b.warn;
      lamp.material=beacon.material=b.warn||ram.position.y<b.lo+2?paint(0xff3024):b.caution?paint(0xffb020):light;
    };
  });
  return (cut,time)=>{
    current(cut,time,d.turbineOn);
    // The flywheel turns with piston 4's stroke; the rod links its pin to the crosshead.
    const q=d.works.pistons[3],phase=((d.works.clock||0)+5-q.delay)%5/5;
    wheel.rotation.x=-phase*Math.PI*2;
    const pinW=new T.Vector3(.45,1.9,0).applyEuler(wheel.rotation).add(wheel.position);
    const head=new T.Vector3(cx,crossY(),(q.z-offsetZ)+Math.sign(crank.z-q.z)*(q.d/2-.2));
    conrod.position.copy(pinW).add(head).multiplyScalar(.5);conrod.scale.z=pinW.distanceTo(head);conrod.lookAt(head.x+O,head.y,head.z+offsetZ);
    for(const update of heads)update();
    for(const update of presses)update();
    dressHeads(w.warning);
    for(const update of updates)update();
    for(const update of rams)update();
    hardware.update();
    signal.material=w.jawOpen?jawGo:jawStop;
  };
}

// The two sides of the same mine gate face Basin Plaza and the landing.
function onCanyonJunction(live,fn){
  const apply=()=>{live.removeEventListener('canyon-junction',apply);fn()};
  if(live.userData.canyonJunction)apply();
  else live.addEventListener('canyon-junction',apply);
}
function canyonGateView(live,d,canyon){
  const C=d.canyon,root=group(live,0,0,C.hubZ),fixed=group(root);
  root.rotation.y=Math.atan2(C.nx,C.nz);
  const oak=0x94502c,cedar=0xc4773d,pine=0xe4a359,bark=0x643521,iron=0x343345,gold=0xffbd43;
  const {half,hinge,base}=C;
  const timber=(g,c,x,y,z,w,h,l)=>box(g,c,x,y,z,w,h,l);
  const bolt=(g,x,y,z)=>part(g,new T.CylinderGeometry(.086,.086,.055,7),0x9292a0,x,y,z).rotation.x=Math.PI/2;
  function stone(g,x,y,z,w,h,l,c,turn){
    const m=part(g,new T.DodecahedronGeometry(1),c,x,y,z);
    m.scale.set(w,h,l);m.rotation.y=turn;return m;
  }
  const flumeLumps=[];
  // The sand fan now runs directly to the surveyed plaza paving arc.
  const rock=[0xa95f39,0xbe7445,0xdb9356,0xf1b173];
  for(const {side,start,end,v} of C.walls){
    // The stepped buttresses nest into the green plaza wall.
    for(let j=0;j<3;j++){
      const x=side*(8.35+j*2.68),z=46.3-j*.58;
      if(side<0)for(let k=0;k<4-j;k++){
        const lump=stone(fixed,x+side*.25*k,8.7+2.98*k,z,2.64-.19*k,2.6,2.36,rock[k],j*.8+.15*k);
        flumeLumps.push(lump);
      }
      // Splashdown side: six folded blades, the same corner count, under the planting in splash-planting.js.
      if(side<0)gateBlades(j,part,fixed);
      else for(let k=0;k<6;k++){
        const leaf=part(fixed,new T.OctahedronGeometry(1),k%2?0x96bc40:0x438447,x+.55*Math.cos(k),9,z-2+.35*Math.sin(k));
        leaf.scale.set(.37,1.28,.3);leaf.rotation.z=Math.cos(k)*.87;
      }
    }
  }
  // The runout side of the gate meets the layered cliff: fitted ledges inside the old lumps.
  const flume=hubFlumeRock(root,flumeLumps);
  const bank=canyonGateRock(root,C);
  // Keep the plaza planting and fitted flume ledges. Separate their
  // original stone cores before the gate frame is baked.
  const cores=group(root);
  cores.add(...flumeLumps);
  onCanyonJunction(live,()=>{bank.removeFromParent();cores.removeFromParent()});
  const leaves=[],fallbackHardware=group(root);fallbackHardware.name="Canyon gate procedural hardware fallback";
  for(const side of [-1,1]){
    const leaf=group(root,side*half,base,hinge);
    const mid=-side*half/2;
    for(let i=0;i<8;i++)timber(leaf,[cedar,0xb46734,0xd48643,0xbc6b39][i%4],-side*(i+.5)*half/8,4,0,half/8-.012,8,.46);
    timber(leaf,bark,mid,4,0,half,7.98,.35);
    for(const face of [-1,1]){
      for(const h of [.31,7.68])timber(leaf,pine,mid,h,.28*face,half,.44,.15);
      for(const x of [-side*.25,-side*(half-.25)])timber(leaf,oak,x,4,.29*face,.43,7.15,.17);
      timber(leaf,0xe39953,mid,4,.3*face,Math.hypot(half-1,6.55),.41,.15).rotation.z=-side*Math.atan2(6.55,half-1);
      for(const h of [1.45,6.51]){
        timber(leaf,iron,-side*1.79,h,.42*face,3.55,.32,.1);
        for(const n of [.35,1.7,3.3])bolt(leaf,-side*n,h,.49*face);
      }
      timber(leaf,iron,-side*(half-.55),3.85,.42*face,.65,.79,.11);
      part(leaf,new T.TorusGeometry(.235,.061,6,14),gold,-side*(half-.55),3.71,.55*face);
    }
    bake(leaf);leaves.push({side,leaf});
    const x=side*(half+.65);
    timber(fallbackHardware,bark,x,14,hinge,1.35,12.3,3.35);
    for(const face of [-1,1]){
      const z=hinge+face*1.72;
      timber(fallbackHardware,cedar,x,14,z,1.08,12.2,.36);
      for(const h of [8.67,15.3,18.94])timber(fallbackHardware,iron,x,h,z,1.36,.35,.61);
      timber(fallbackHardware,oak,x,14.75,z+face*.54,.23,.23,1.45);
      const lz=z+face*1.12;
      timber(fallbackHardware,0xffda60,x,13.91,lz,.67,1.11,.65);
      for(const h of [13.3,14.5])timber(fallbackHardware,iron,x,h,lz,.88,.18,.85);
      for(const dx of [-.31,.31])for(const dz of [-.3,.3])timber(fallbackHardware,iron,x+dx,13.9,lz+dz,.07,1.2,.07);
    }
  }
  timber(fallbackHardware,bark,0,17.98,hinge,14.2,3.96,2);
  for(const face of [-1,1]){
    for(let i=0;i<5;i++){
      const y=16.41+i*.78;
      if(face>0 || (i!==0 && i!==4)){
        timber(fallbackHardware,i%2?oak:cedar,0,y,hinge+face*1.19,15.2-i*.29,.75,.82);
        continue;
      }
      // Plaza lintels sit behind the arched lettering and lap over both posts.
      const span=i===0?15.2:14.6;
      timber(fallbackHardware,0xd88540,0,y,hinge-1.44,span,.72,.82);
      timber(fallbackHardware,pine,0,y+.307,hinge-1.86,half*2,.076,.04);
      timber(fallbackHardware,bark,0,y-.312,hinge-1.86,half*2,.084,.04);
      for(const side of [-1,1]){
        const x=side*(half+.65),w=span/2-half;
        timber(fallbackHardware,0xd88540,side*(half+w/2),y,hinge-1.93,w,.72,.38);
        timber(fallbackHardware,pine,side*(half+w/2),y+.307,hinge-2.13,w,.076,.04);
        timber(fallbackHardware,bark,side*(half+w/2),y-.312,hinge-2.13,w,.084,.04);
        part(fallbackHardware,new T.CylinderGeometry(.18,.18,.09,8),iron,x,y,hinge-2.16).rotation.x=Math.PI/2;
        bolt(fallbackHardware,x,y,hinge-2.22);
      }
    }
    // Short sleepers and a pair of iron rails silhouette the old haul track.
    timber(fallbackHardware,iron,0,20.38,hinge+face*.69,15.8,.17,.14);
    for(let i=-7;i<=7;i++)timber(fallbackHardware,bark,i,20.14,hinge,.26,.24,2.2);
  }
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=256;
  const ctx=canvas.getContext('2d');
  ctx.beginPath();ctx.moveTo(10,83);ctx.quadraticCurveTo(512,-61,1014,83);ctx.lineTo(980,245);ctx.quadraticCurveTo(512,130,44,245);ctx.closePath();
  ctx.fillStyle='#ffce80';ctx.fill();ctx.lineJoin='round';ctx.strokeStyle='#65301d';ctx.lineWidth=18;ctx.stroke();
  ctx.font='1000 99px Georgia,serif';ctx.fillStyle='#542b1d';ctx.textAlign='center';ctx.textBaseline='middle';
  const title='CANYON PASSAGE',width=ctx.measureText(title).width;
  ctx.translate(512,108);ctx.scale(883/width,1);let pen=-width/2;
  for(const ch of title){
    const w=ctx.measureText(ch).width,u=pen+w/2;
    ctx.save();ctx.translate(u,225*(u/width)**2);ctx.rotate(.46*u/width);ctx.fillText(ch,0,0);ctx.restore();pen+=w;
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  const sign=new T.MeshBasicMaterial({map,alphaTest:.35});
  preserveTrialColor(sign);
  for(const side of [-1,1]){
    const panel=part(root,new T.PlaneGeometry(10.8,2.7),sign,0,18.05,hinge+side*1.92);
    if(side>0)canyon.gatePrint=panel;
    else canyon.entrance=panel;
    panel.rotation.y=side<0?Math.PI:0;panel.castShadow=false;
  }
  const frame=bake(fixed);
  indexSmallFixed(frame,'Canyon gate frame');
  bake(fallbackHardware); // separate only the wood/iron; keep original rock
  // Keep both existing title plane Meshes as the exact same camera and hide/show
  // anchors (completion-view and canyonScenery depend on those transforms).
  // Asset's leaf roots retain the existing x ±5.5 / y 8 / u 48 hinge contract.
  parkAsset('CanyonGate',asset=>{
    const named=name=>asset.children.find(o=>o.name===name);
    const arch=named('GateFixed'),logo=named('GateLogo');
    const doors=[named('GateLeafLeft'),named('GateLeafRight')];
    if(!arch||!logo||doors.some(o=>!o)||asset.children.length!==4)
      throw Error('Canyon gate asset roots missing');
    let meshes=0,triangles=0;
    asset.traverse(o=>{
      if(!o.isMesh)return;
      const mats=Array.isArray(o.material)?o.material:[o.material];
      if(!mats.every(m=>m?.isMeshStandardMaterial))throw Error('Canyon gate requires PBR material');
      meshes++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;
      o.castShadow=o.receiveShadow=true;
    });
    if(meshes!==21||triangles>40000||triangles<20000)
      throw Error('Canyon gate mesh budget');
    for(const [i,side] of [-1,1].entries()){
      const door=doors[i],bb=new T.Box3().setFromObject(door,true);
      if(Math.abs(door.position.x-side*half)>.0001||Math.abs(door.position.y)>.0001||
          Math.abs(door.position.z)>.0001||bb.min.y<-.03||Math.abs(bb.max.y-8)>.03||
          bb.min.x<(side<0?-half:0)-.03||bb.max.x>(side<0?0:half)+.03||
          Math.max(Math.abs(bb.min.z),Math.abs(bb.max.z))>.62)
        throw Error('Canyon gate leaf pivot or sweep fit');
    }
    const frameBounds=new T.Box3().setFromObject(arch,true),logoBounds=new T.Box3().setFromObject(logo,true);
    if(frameBounds.min.x< -7.85||frameBounds.max.x>7.85||frameBounds.min.y<-.03||
        frameBounds.max.y>12.49||Math.max(Math.abs(frameBounds.min.z),Math.abs(frameBounds.max.z))>2.46||
        logoBounds.min.x< -7.00||logoBounds.max.x>7.00||logoBounds.min.y< -2.0||
        logoBounds.max.y>2.46||logoBounds.min.z<-.46||logoBounds.max.z>.70)
      throw Error('Canyon gate header fit');
    // Commit only once every root, material, geometry and bound validates.
    // No gameplay collision, camera path, reveal state or switch logic changes.
    root.add(arch);arch.position.set(0,base,hinge);
    for(const [i,door] of leaves.entries()){
      const old=door.leaf.children.slice(),part=doors[i];
      door.leaf.add(part);part.position.set(0,0,0);
      for(const o of old)o.visible=false;
    }
    for(const [i,panel] of [canyon.entrance,canyon.gatePrint].entries()){
      if(!i)logo.traverse(o=>{if(o.isMesh)preserveTrialColor(o.material)});
      const mark=i?logo.clone(true):logo;
      panel.add(mark);mark.position.set(0,0,0);mark.rotation.set(0,0,0);
    }
    sign.visible=false;fallbackHardware.visible=false;
    root.userData.canyonGateArtRevision=1;
  },'gate-pbr-v3-20261230');
  function update(dt){
    for(const door of leaves)door.leaf.rotation.y=door.side*C.angle;
    canyon.preview.userData.gateLever(C.open,dt);
  }
  return {update,flume};
}


// The two stalls and covered seating share a timber frame and canvas trim.
function marketFront(parent,site,nursery){
  const g=group(parent,site.x,20,site.z);g.rotation.y=site.yaw;
  const swim=site.kind==='swim',bark=0x77391f,oak=0xb56830,honey=0xe69947,cream=0xffedbd,
    ink=0x104558,red=0xe95132,aqua=0x16afa4,lemon=0xffb72d,trim=swim?red:aqua;
  const beam=(c,x,y,z,w,h,d)=>box(g,c,x,y,z,w,h,d);
  for(const {type,u,v,w,d,lo,hi} of site.parts){
    const panel=c=>beam(c,u,(lo+hi)/2,v,w,hi-lo,d);
    if(type==='grove'){
      rod(g,0xae5933,u,.47,v,1.52,.94,1.22);
      rod(g,cream,u,.97,v,1.64,.17);
      rod(g,0x498238,u,1.08,v,1.48,.11);
      const begin=g.children.length;
      palm(g,u,1,v,site.kind==='shade'?5:7);
      for(let i=0;i<9;i++){
        const a=i*2.4,xx=u+Math.cos(a),zz=v+Math.sin(a);
        const m=part(g,new T.IcosahedronGeometry(1),i%2?0x8fcf25:0x27a94c,xx,1.42,zz);
        m.scale.set(.65,.48,.65);
        part(g,new T.IcosahedronGeometry(.24),i%2?lemon:red,xx,1.85,zz);
      }
      nursery.planter(g,begin,site,u,v,true);
    }else if(type==='back'||type==='side'){
      panel(type==='back'?bark:oak);
      if(type==='side'){
        beam(honey,u,3.73,.31,.65,7.46,.21);
        for(const y of [.42,4.34,6.74])beam(bark,u,y,.38,.85,.25,.22);
      }
    }else if(type==='roof'){
      panel(oak);
      for(let i=0;i<5;i++)beam(i%2?honey:0xce793b,0,5.62+.43*i,.98,14.45,.415,.22);
      beam(bark,0,7.63,-2,14.94,.29,6.52);
      beam(honey,0,7.8,-2,14.97,.13,6.55);
    }else if(type==='awning'){
      for(let i=-8;i<=8;i++){
        const c=i%2?cream:trim,x=i*w/17;
        beam(c,x,4.98,v,w/17+.004,.14,2.4).rotation.x=.32;
        // Scalloped canvas hem with a darker stitched edge.
        const shade=i%2?0xe1b982:swim?0xb73425:0x097771;
        beam(c,x,4.5,2.18,w/17,.34,.17);
        for(const [z,col,r] of [[2.25,shade,.495],[2.27,c,.457]]){
          const hem=part(g,new T.CircleGeometry(r,10,Math.PI,Math.PI),col,x,4.39,z);
          hem.scale.set(w/17,.39,1);
        }
      }
      beam(bark,0,5.4,.02,14.34,.24,.34);
    }else if(type==='counter'){
      panel(oak);
      for(let i=-13;i<=13;i++)beam(i%2?aqua:0x1c8c87,i*.45,.66,v+.77,.43,1.11,.12);
      box(g,cream,0,1.32,v,12.57,.18,1.68,.075);
      box(g,honey,0,1.201,v+.77,12.36,.09,.1,.03);
      // Recessed diagnostic tray with a luminous four-cell readout.
      box(g,ink,0,.78,v+.846,1.78,.68,.14,.066);
      box(g,honey,0,.78,v+.92,1.61,.51,.05,.02);
      box(g,ink,0,.78,v+.951,1.51,.42,.04,.016);
      for(let i=0;i<4;i++)box(g,0x6bffcc,(i-1.5)*.345,.78,v+.98,.285,.3,.036,.017);
      box(g,ink,0,1.438,v+.32,1.38,.065,.75,.03);
      box(g,aqua,0,1.478,v+.32,1.2,.025,.62,.01);
      for(const w of [.14,.5])beam(cream,0,1.5,v+.32,w,.025,.64-w);
    }else if(type==='display'){
      panel(ink);
      beam(honey,u,.55,.22,w,1.1,.24);
      for(const x of [u-w/2,u+w/2])beam(honey,x,2.66,.23,.19,5.32,.27);
      for(const y of [1.15,4.34])beam(cream,u,y,.32,w,.12,.29);
      if(!swim){
        // Backlit battery windows with brass bezels and recessed charge bars.
        const mint=0x6bffcc;
        for(let j=-4;j<=4;j++)beam(0x086375,u+j*.36,2.73,.2,.31,3.04,.08);
        for(const [r,z,col] of [[1.28,.28,honey],[1.18,.31,cream],[1.07,.34,ink]])
          part(g,new T.CircleGeometry(r,48),col,u,2.73,z);
        for(let j=0;j<4;j++)
          part(g,new T.RingGeometry(.68,.95,12,1,j*Math.PI/2+.055,Math.PI/2-.11),mint,u,2.73,.365);
        for(const w of [.32,1.03])beam(cream,u,2.73,.4,w,1.35-w,.06);
        for(const side of [-1,1]){
          beam(ink,u+side*1.54,2.72,.3,.19,2.95,.16);
          for(let i=0;i<6;i++)beam(i>3?lemon:mint,u+side*1.54,1.64+i*.43,.397,.115,.31,.05);
        }
        continue;
      }
      // A striped towel and a contrasting life ring in each display window.
      for(let i=-3;i<=3;i++)beam(i%2?cream:u<0?aqua:red,u+i*.32,2.78,.21,.32,2.94,.07);
      ring(g,u<0?red:lemon,u,2.77,.53,1.02,.27);
      for(let j=0;j<4;j++){
        const a=j*Math.PI/2;
        part(g,new T.TorusGeometry(1.02,.301,12,6,.37),cream,u,2.77,.53).rotation.z=a-.185;
      }
    }else if(type==='planter'){
      panel(bark);beam(honey,u,1,v,1.84,.23,2);
      const begin=g.children.length;
      for(let i=0;i<7;i++){
        const a=i*2.4;
        part(g,new T.IcosahedronGeometry(1,1),i%2?0x62ad2b:0x208150,u+.55*Math.cos(a),1.26,v+.55*Math.sin(a)).scale.set(.39,.65,.38);
        if(i%2)part(g,new T.IcosahedronGeometry(.24),i===3?lemon:red,u+.58*Math.cos(a),1.92,v+.59*Math.sin(a));
      }
      nursery.planter(g,begin,site,u,v,false);
    }else if(type==='bench'){
      // Sawn end frames carry the seat and the backrest: each profile is [depth,height], cut across the bench.
      const sawn=(c,x,y,z,profile,width)=>{
        const geo=new T.ExtrudeGeometry(new T.Shape(profile.map(([a,b])=>new T.Vector2(a,b))),{depth:width,bevelEnabled:false});
        geo.translate(0,0,-width/2);geo.rotateY(-Math.PI/2);
        return part(g,geo,c,x,y,z);
      };
      const eased=(h,t,r)=>[[r-t/2,-h/2],[t/2-r,-h/2],[t/2,r-h/2],[t/2,h/2-r],[t/2-r,h/2],[r-t/2,h/2],[-t/2,h/2-r],[-t/2,r-h/2]];
      // Seat top (.64), backrest face and overall extents stay where the collider and seated guest expect them.
      for(let i=0;i<4;i++)sawn(honey,u,.59,v-.42875+i*.3075,eased(.1,.2725,.025),w);
      for(let j=0;j<3;j++)sawn(oak,u,.84+j*.32,v-.5475,eased(.27,.065,.02),w);
      for(const x of [u-1.6,u+1.6])sawn(bark,x,0,v,[[-.665,0],[-.505,0],[-.47,.26],[-.36,.38],[.36,.38],[.46,.26],
        [.49,0],[.64,0],[.625,.54],[-.58,.54],[-.58,1.57],[-.665,1.57]],.18);
    }else if(type==='pole')panel(oak);
    else if(type==='shade'){
      for(const x of [-2.62,2.62]){
        for(const side of [-1,1]){
          beam(0xffba4a,x+side*1.34,4.58,v,2.9,.16,d).rotation.z=-side*.26;
          beam(cream,x+side*1.34,4.58,v+d/2,2.9,.21,.14).rotation.z=-side*.26;
        }
      }
      beam(bark,0,4.13,-2,11,.25,.3);
      for(const x of [-4.9,0,4.9]){
        beam(bark,x,3.7,-.53,.12,1,.12);
        beam(lemon,x,3.13,-.53,.45,.65,.45);
        for(const y of [2.78,3.48])beam(bark,x,y,-.53,.56,.12,.56);
      }
      for(const x of [-4.95,0,4.95]){
        beam(bark,x,4.11,-.72,.19,.19,3.72);
        beam(bark,x,3.55,-1.28,.16,.16,1.78).rotation.x=-.76;
      }
    }
  }
  if(site.kind==='upgrades'){
    beam(aqua,0,.014,0,5.35,.028,.24);
    for(const side of [-1,1]){
      const x=side*2.69;
      beam(ink,x,2.11,.36,.24,4.22,.24);
      beam(0x6bffcc,x,2.11,.5,.09,3.5,.055);
      for(const y of [.22,4.03])beam(lemon,x,y,.38,.35,.4,.32);
    }
    beam(ink,0,3.27,-3.90,12.34,3.65,.26);
    for(const x of [-4.16,4.16]){
      for(const y of [2.02,3.25,4.48])beam(honey,x,y,-3.63,3.52,.14,.56);
      for(const dx of [-1.2,-.4,.4,1.2]){
        for(const y of [2.64,3.87]){
          const X=x+dx;
          rod(g,dx>0?aqua:lemon,X,y,-3.62,.29,.88);
          for(const side of [-1,1])rod(g,cream,X,y+side*.39,-3.62,.31,.12);
          rod(g,ink,X,y+.5,-3.62,.16,.1);
        }
      }
    }
    for(const x of [-2.12,2.12])beam(honey,x,3.19,-3.62,.16,3.53,.38);
    for(const [radius,z,col] of [[1.02,-3.71,honey],[.92,-3.68,aqua]])
      part(g,new T.CircleGeometry(radius,48),col,0,3.39,z);
    for(const w of [.36,1.24])beam(cream,0,3.39,-3.62,w,1.6-w,.1);
    for(const x of [-1.32,1.32]){
      beam(honey,x,1.46,-3.23,.8,.1,.5);
      beam(ink,x,1.61,-3.23,.22,.32,.25);
      box(g,cream,x,1.94,-3.23,.94,.71,.18,.078);
      box(g,ink,x,1.94,-3.128,.83,.61,.05,.024);
      for(let j=0;j<4;j++)beam(0x6bffcc,x+(j-1.5)*.18,1.94,-3.09,.13,.36,.03);
    }
  }
  if(site.kind==='swim'||site.kind==='upgrades'){
    for(const side of [-1,1]){
      beam(bark,side*6,7.8,-2,1.7,.28,6.8);
      // Brace from the upright to the underside, clear of the canvas.
      beam(oak,side*6.38,4.22,.93,.18,.18,1.52).rotation.x=-.73;
    }
    beam(bark,0,6.49,1.15,11.83,1.95,.3);
    const sign=label(g,swim?'SWIM SHOP':'UPGRADES',0,6.49,1.32,9.15,1.6,swim?'#105474':'#074052','#fff3c3');
    const ctx=sign.material.map.image.getContext('2d');
    ctx.strokeStyle='#ffce72';ctx.lineWidth=3;ctx.strokeRect(4,4,504,104);
    for(const y of [5.62,7.36])beam(honey,0,y,1.32,11.86,.12,.14);
    for(const side of [-1,1]){
      const x=side*5.19;
      part(g,new T.CircleGeometry(.68,16),honey,x,6.49,1.38);
      part(g,new T.CircleGeometry(.59,16),ink,x,6.49,1.395);
      if(swim){
        for(let j=0;j<8;j++)part(g,new T.RingGeometry(.24,.448,5,1,j*Math.PI/4,Math.PI/4),j%2?red:cream,x,6.49,1.42);
      }else{
        for(const w of [.27,.86])beam(cream,x,6.49,1.45,w,1.13-w,.07);
      }
    }
    for(const x of [-5.65,5.65]){
      const side=Math.sign(x);
      beam(bark,x+side*.42,4.22,.59,1.03,.12,.13);
      beam(bark,x,4.07,.59,.1,.36,.1);
      beam(0xffc44b,x,3.38,.59,.53,.82,.51);
      beam(0xffefae,x,3.38,.854,.39,.65,.025);
      for(const dx of [-.26,.26])for(const dz of [-.25,.25])
        beam(bark,x+dx,3.38,.59+dz,.065,.83,.065);
      for(const y of [2.94,3.81]){
        beam(bark,x,y,.59,.69,.1,.67);
        beam(honey,x,y+(y>3?.085:-.085),.59,.46,.075,.45);
      }
    }
    // Sunlit back shelves, rolled towels.
    if(swim)for(const x of [-4,0,4]){
      beam(0x90431f,x,2.64,-3.99,3.87,5.28,.12);
      for(let j=0;j<3;j++){
        const y=.88+j*1.16;
        beam(honey,x,y,-3.81,3.81,.17,.52);
        for(let i=-2;i<=2;i++){
          const col=[red,cream,aqua,lemon,0x85bc43][(i+2+j)%5],u=x+i*.68;
          rod(g,col,u,y+.41,-3.74,.306,.57).rotation.x=Math.PI/2;
        }
      }
    }
  }
  if(swim||site.kind==='upgrades'){
    const flowers=marketFlowers();
    for(const side of [-1,1])flowers.crown(side,swim);
    const bed=flowers.geometry(true);
    part(g,bed,0xffffff);
    const front=bake(g);
    // The solid bake uses one tint per part. Restore the last part's
    // gradients before the ordinary lossless static pack runs.
    const color=front.geometry.attributes.color,paint=bed.attributes.color;
    for(let i=0,start=color.count-bed.index.count;i<bed.index.count;i++){
      color.copyAt(start+i,paint,bed.index.getX(i));
    }
    if([39612,24840].includes(color.count-bed.index.count))indexStaticStone(front);
  }else{
    const front=bake(g);
    if(site.kind==='shade')timberFinish(front,'shade');
  }
}

// A seamless two-by-two repeat. Each crossing alternates the upper cord.
// The open texels carry yarn colour too, avoiding dark fringes in the mips.
function orangeWebbing(){
  const size=128,rgba=new Uint8Array(size*size*4);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=(x+.5)/64,v=(y+.5)/64;
    const i=Math.round(u),j=Math.round(v),a=(u-i)/.115,b=(v-j)/.115;
    const warp=(i+j)%2===0?Math.abs(a)<1:Math.abs(b)>1;
    const edge=warp?a:b,under=warp?b:a;
    const strand=Math.sqrt(Math.max(0,1-edge*edge));
    const sheen=.82+.18*Math.cos(15*edge+6.28*(warp?v:u));
    const light=Math.abs(edge)<1?
      (.52+.48*strand)*sheen*(Math.abs(under)>1&&Math.abs(under)<1.5?.72:1):.85;
    const k=(y*size+x)*4;
    rgba[k]=255*light;rgba[k+1]=(warp?121:97)*light+26*Math.max(0,1-Math.abs(edge+.32)*4);
    rgba[k+2]=24*light;rgba[k+3]=255*T.MathUtils.smoothstep(1-Math.min(Math.abs(a),Math.abs(b)),0,.17);
  }
  const map=new T.DataTexture(rgba,size,size);
  map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
  map.anisotropy=4;map.generateMipmaps=true;map.needsUpdate=true;
  return map;
}

function orangeGuard(parent,leg,curve,radius,at,a,b){
  const length=curve.getLength(),count=Math.ceil(length/.48),sides=64;
  const fabric=new T.TubeGeometry(curve,count,radius,sides,false);
  // Turn the textile 45 degrees with an integer repeat across the seam.
  // TubeGeometry uses arc length around the rolled centreline, not track time.
  const cycles=54,pitch=2*Math.PI*radius/cycles,uv=fabric.attributes.uv;
  for(let i=0;i<uv.count;i++){
    const t=uv.getX(i)*length/pitch,r=uv.getY(i)*cycles;
    uv.setXY(i,t+r,t-r);
  }
  const cloth=new T.MeshPhongMaterial({map:orangeWebbing(),transparent:true,opacity:.86,
    depthWrite:false,side:T.DoubleSide,shininess:9,specular:0x241509});
  const screen=new T.Mesh(fabric,cloth);
  screen.name='Summit · woven amber guard';screen.renderOrder=2;parent.add(screen);

  // A rolled edge on either side of the enamel band. Duplicate the
  // colour boundaries but interpolate normals along each circular edge.
  const navy=0x15365b,blue=0x305582,gold=0xffb41e;
  const profile=[[-.106,-.022],[-.119,-.009],[-.119,.039],[-.111,.063],[-.094,.076],
    [-.056,.076],[-.047,.081],[.047,.081],[.056,.076],[.094,.076],
    [.111,.063],[.119,.039],[.119,-.009],[.106,-.022]];
  const paint=[navy,navy,blue,blue,navy,gold,gold,gold,navy,blue,blue,navy,navy,navy];
  const parts=[],pos=[],normal=[],rgb=[],idx=[],steps=80;
  for(let j=0;j<profile.length;j++){
    const [z,h]=profile[j],[w,k]=profile[(j+1)%profile.length];
    const colour=new T.Color(paint[j]),offset=pos.length/3,d=Math.hypot(w-z,k-h);
    for(let i=0;i<steps;i++){
      const theta=2*Math.PI*i/steps,x=Math.cos(theta),y=Math.sin(theta);
      for(const [u,r] of [[z,h],[w,k]]){
        pos.push(x*(radius+r),y*(radius+r),u);
        normal.push(x*(w-z)/d,y*(w-z)/d,(h-k)/d);
        rgb.push(colour.r,colour.g,colour.b);
      }
      const p=offset+2*i,q=offset+2*((i+1)%steps);
      idx.push(p,q,p+1,p+1,q,q+1);
    }
  }
  const rail=new T.BufferGeometry();
  for(const [name,values] of [['position',pos],['normal',normal],['color',rgb]])
    rail.setAttribute(name,new T.Float32BufferAttribute(values,3));
  rail.setIndex(idx);parts.push(rail);
  function fitting(geo,hex,x,y,z,turn=0){
    geo.deleteAttribute('uv');geo.rotateX(turn);geo.translate(x,y,z);
    const col=new T.Color(hex),attr=new T.Float32BufferAttribute(new Float32Array(geo.attributes.position.count*3),3);
    for(let i=0;i<attr.count;i++)attr.setXYZ(i,col.r,col.g,col.b);
    geo.setAttribute('color',attr);parts.push(geo);
  }
  for(const sign of [-1,1]){
    // The rim bead is at ±1.96, .33 above the guard centre.
    fitting(new T.BoxGeometry(.39,.13,.154),navy,2.145*sign,.33,0);
    fitting(new T.BoxGeometry(.128,.228,.223),blue,2.01*sign,.33,0);
    fitting(new T.BoxGeometry(.14,.23,.27),navy,2.34*sign,.33,0);
    for(const end of [-1,1]){
      fitting(new T.CylinderGeometry(.058,.058,.022,16),gold,2.34*sign,.33,end*.141,Math.PI/2);
      fitting(new T.CylinderGeometry(.034,.034,.027,6),0xbed3de,2.34*sign,.33,end*.16,Math.PI/2);
    }
  }
  const ribs=new T.InstancedMesh(mergeGeometries(parts),new T.MeshStandardMaterial({
    vertexColors:true,roughness:.39,metalness:.21}),8);
  for(let i=0;i<8;i++){
    const f=(.13+(length-.26)*i/7)/length;
    const point=curve.getPointAt(f),axis=curve.getTangentAt(f);
    const q=at(a+curve.getUtoTmapping(f)*(b-a));
    const side=new T.Vector3(...leg.section(q,1,.8)).sub(new T.Vector3(...leg.section(q,0,.8)));
    const up=new T.Vector3().crossVectors(axis,side).normalize();
    side.crossVectors(up,axis);
    ribs.setMatrixAt(i,new T.Matrix4().makeBasis(side,up,axis).setPosition(point));
  }
  ribs.name='Summit · rolled safety collars';ribs.receiveShadow=true;parent.add(ribs);
  staticInstanceBatch(ribs,20);
}

// A single mipmapped diamond weave for the tensioned sheet and its skirt.
// Keep it outside the mount traversal used to fit the support saddles.
function summitGuard(parent,bowl){
  const {contour,roof,faces:idx,uv,rings}=bowl.guard,n=contour.length;
  const tile=document.createElement('canvas');tile.width=tile.height=128;
  const ctx=tile.getContext('2d');
  ctx.strokeStyle='#10284b';ctx.lineWidth=3.5;ctx.beginPath();
  ctx.moveTo(0,0);ctx.lineTo(128,128);ctx.moveTo(128,0);ctx.lineTo(0,128);ctx.stroke();
  const mesh=new T.CanvasTexture(tile);
  mesh.wrapS=mesh.wrapT=T.RepeatWrapping;mesh.colorSpace=T.SRGBColorSpace;
  const pos=roof.flatMap(p=>[p.x,p.y,p.z]);
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv.map(t=>t/.87),2));geo.setIndex(idx);
  const fabric=new T.MeshBasicMaterial({map:mesh,transparent:true,opacity:.75,depthWrite:false,side:T.DoubleSide});
  fabric.forceSinglePass=true;
  const cover=new T.Mesh(geo,fabric);cover.name='Summit safety net';parent.add(cover);
  const frame=group(parent);
  const cable=(points,r,closed=false)=>{
    const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(p.x,p.y,p.z)),closed);
    part(frame,new T.TubeGeometry(curve,closed?140:32,r,6,closed),0x253f60);
  };
  for(const j of [0,3,7])cable(roof.slice(j*n,(j+1)*n),j===0?.038:.024,true);
  // The two end ribs sit either side of the inlet crown.
  for(const i of [1,47,58,66,...Array.from({length:14},(_,k)=>70+k*8),186]){
    const points=Array.from({length:rings},(_,j)=>roof[j*n+i]);
    points.push(roof.at(-1));cable(points,.036);
  }
  const bakedSummitNetFrame=bake(frame);bakedSummitNetFrame.castShadow=false;
  if(bakedSummitNetFrame.geometry.attributes.position.count===37008)indexStaticStone(bakedSummitNetFrame);
  return fabric;
}

// Separate from the ride tags. The low trough changes from open to boost
// beneath the bridge, and neither the seat nor the follow camera changes.
function summitReturnNet(parent,leg,{arch,sides},fabric){
  const pitch=leg.length/(leg.track.length-1),cut=leg.bowlCut;
  const last=85; // 56.79 m from the outlet, above the first jet climb.
  const cols=16,pos=[],uv=[],idx=[],frame=group(parent);
  const cord=points=>{
    const curve=new T.CatmullRomCurve3(points);
    part(frame,new T.TubeGeometry(curve,cols,.037,6),0x253f60);
  };
  function row(s,left,right,hoop){
    const base=pos.length/3,points=[];
    const w=T.MathUtils.smoothstep(s,0,pitch*cut);
    for(let j=0;j<=cols;j++){
      const angle=j*Math.PI/cols,f=(1-Math.cos(angle))*.5;
      const p=left.clone().lerp(right,f);
      // Carry the cutaway of the round outlet right up to its gold rim.
      const k=j*(arch.length-1)/cols;
      const rise=arch[k].clone().sub(arch[0].clone().lerp(arch.at(-1),f));
      p.addScaledVector(rise,1-w);
      p.y+=1.94*Math.sin(angle)*w;
      points.push(p);
      pos.push(p.x,p.y,p.z);
      uv.push(s/.87,angle*1.92/.87);
      if(base&&j){
        const a=base+j,b=a-cols-1;
        idx.push(b-1,b,a,b-1,a,a-1);
      }
    }
    if(hoop)cord(points);
  }
  const [a,b]=sides;
  for(let i=0;i<a.length;i++)row(pitch*cut*i/(a.length-1),a[i],b[i],i>0&&i%8===0);
  // Use the same banked rail centres as flume(), including the slope
  // under the terrace. Finish on a full rib at the marked station.
  for(let i=cut+1;i<=last;i++){
    const q=leg.track[i],rim=side=>new T.Vector3(q.x+side*1.92*Math.cos(q.face),
      q.y+1.13+side*.5*q.bank,q.z-side*1.92*Math.sin(q.face));
    row(i*pitch,rim(-1),rim(1),(i-cut)%4===0);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(idx);
  const net=new T.Mesh(geo,fabric);
  net.name='Return safety net';
  parent.add(net);
  const bakedReturnNetFrame=bake(frame);bakedReturnNetFrame.castShadow=false;
  if(bakedReturnNetFrame.geometry.attributes.position.count===12672)indexStaticStone(bakedReturnNetFrame);
}


// The tower bolts to the isolated upper bench. All coordinates are park-local.
function* dressWheelPlaza(parent,W,S,O,pavers,summitFurniture,d,wheelCore,wheelCoreBake,nursery){
  const g=group(parent),steel=0x456f89,steelHi=0x92c5dc,gold=0xffb52d,teal=0x097888,navy=0x163854;
  const h=W.ridge.h,deck=S.deck.h,frame=deck+4.55;
  const retiredRear=group(g);

  const beam=(a,b,c,w=.15)=>{
    const u=new T.Vector3(...a),v=new T.Vector3(...b),dir=v.clone().sub(u);
    const m=box(g,c,...u.lerp(v,.5).toArray(),w,dir.length(),w);
    m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize());
  };
  for(const b of d.summitLayout?[]:[S.land,S.deck]){
    const x=b.x-O,foot=x-b.w/2+.25,end=x+b.w/2-.25;
    box(summitFurniture,steel,x,b.h-.43,b.z,b.w+.08,.29,b.d+.08);
    box(summitFurniture,gold,x,b.h-.16,b.z,b.w+.1,.14,b.d+.1);
    const z0=b.z-b.d/2+.26,z1=b.z+b.d/2-.26;
    for(const q of [foot,end])for(const z of [z0,z1]){
      const base=q< -33?30:h,top=b===S.deck?frame:b.h;
      box(g,steel,q,(top+base)/2,z,.3,top-base,.3);
      box(g,0xe6d4b5,q,base+.23,z,.76,.46,.76);
      box(g,navy,q,base+.51,z,.49,.12,.49);
      for(let j=1;j<=3;j++)box(g,steelHi,q,b.h-j*.17,z,.37,.09,.37);
    }
    for(const z of [z0,z1]){
      const low=b===S.deck?30:h;
      beam([foot,low,z],[end,b.h-.5,z],steelHi,.21);
      beam([end,low,z],[foot,b.h-.5,z],steelHi,.21);
    }
    for(const q of [foot,end]){
      const base=q< -33?30:h;
      beam([q,base,z0],[q,b.h-.5,z1],steelHi,.18);
      beam([q,base,z1],[q,b.h-.5,z0],steelHi,.18);
    }
  }
  const cx=S.deck.x-O;
  if(!d.summitLayout){
  for(const k of [-1,1]){
    const x=cx+k*4.4;
    box(g,teal,cx+2.2*k,frame+.85,S.deck.z,4.78,.22,9.8).rotation.z=-k*Math.atan2(1.7,4.4);
    box(g,gold,x,frame,S.deck.z,.18,.33,9.9);
    for(const z of [-105.6,-95.8]){
      beam([cx,frame+1.7,z],[x,frame,z],gold,.26);
      beam([cx+k*3.5,frame-1.3,z-.85*Math.sign(z-S.deck.z)],[cx+k*2,frame,z-.85*Math.sign(z-S.deck.z)],steelHi);
    }
  }
  box(g,gold,cx,frame+1.7,S.deck.z,.23,.24,9.95);
  box(g,navy,cx,frame-.06,-96,7.8,1.6,.35);
  label(g,'SUMMIT SLIDE',cx,frame,-95.8,7.4,1.43,'#11455a');
  }
  for(const f of d.summitLayout?[]:[S.f1,S.f2]){
    for(const z of [f.z-1.54,f.z+1.54]){
      for(let j=0;j<22;j++){
        const x=-30.5+(j+.5)*9.5/22;
        box(summitFurniture,steelHi,x,f.topAt(O+x)+.4,z,.05,1.04,.05);
      }
    }
  }
  // Use the same stone on both tiers. Keep the turbine cut open.
  yield;const floor=pavers.batch('Sun Wheel paving');
  const house=d.canopy.hydro.house;
  if(W.bay)aroundBay(W.bay,-33,house.x0,-119,-64.3,(...r)=>floor.rect(...r,9.512,0xedc395));
  else floor.rect(-33,house.x0,-119,-64.3,9.512,0xedc395);
  floor.rect(house.x0,33,house.z1,-64.3,9.512,0xedc395);
  floor.rect(-33,-16.7,-119,-68,h+.012,0xedc395);
  floor.draw(g);
  // The seed the retired paving print and west bluffs left behind, so everything below keeps its shape.
  let seed=76876540;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  // Non-climbable outcrops stay on the retaining mass.
  const tones=[0xbd7951,0xcb8c5e,0xd59b68,0xdcac79,0xb9714f];
  const leaf=new T.IcosahedronGeometry(1,0),colors=[0x126745,0x3d8d37,0x77ad38,0x94bb38];
  function spray(x,y,z,r,root=g){
    for(let i=0;i<11;i++){
      const a=i*2.4,s=r*(.68+.38*rand());
      const m=part(root,leaf,colors[i%4],x+.48*s*Math.sin(a),y+s*.32,z+.48*s*Math.cos(a));
      m.scale.set(.24*s,.72*s,.15*s);m.rotation.order='YXZ';m.rotation.set(.5+i*.09,a,0);
    }
    for(let i=0;i<4;i++){
      const m=part(root,leaf,i%2?0xffb627:0xf15d2f,x+r*(rand()-.5),y+.81*r,z+r*(rand()-.5));m.scale.setScalar(.2*r);
    }
  }
  function* bluff(x,z,len,along,base,height,rows,depth,rockGroup=g){
    const n=Math.ceil(len/5);
    for(let j=0;j<rows;j++)for(let i=0;i<n;i++){yield;
      const t=(i+.5+((i&&i<n-1)?(.36*Math.sin(j*2.78+i*.52)):0))*len/n;
      const y=base+(j+.5+.14*Math.sin(i*1.13+j*.93))*height/rows;
      const reach=depth*(.63+rand()*.32)*(1-j*.09);
      const geo=new T.CylinderGeometry(1,1,1,10,4),pos=geo.attributes.position;
      const pitch=(rand()-.5)*.17;
      for(let k=0;k<pos.count;k++){
        const u=pos.getX(k),v=pos.getY(k),w=pos.getZ(k),bevel=Math.abs(v)>.45?.76:1;
        const rise=(v*1.42+pitch*u+.045*w)*height/rows;
        pos.setXYZ(k,(u*bevel+v*.19)*len/n*.84,Math.min(base+height-y,rise),(w*bevel-v*.22)*reach);
      }
      geo.computeVertexNormals();
      const X=x+(along?0:t),Z=z-(along?t:0);
      rockPart(part(rockGroup,geo,tones[Math.floor(rand()*5)],X,y,Z),ROCK.natural).rotation.y=along?Math.PI/2:0;
      if(reach>.5&&(j===rows-1||rand()<.46)){
        // The rear wall has its own planting now. Its old sprays stay in the shared bake, so the
        // indexed front walls keep every vertex, but shrink out of sight inside the rock.
        const gone=rockGroup===retiredRear,size=gone?.02:1;
        const px=X+(along?reach*.72:0),pz=gone?z-2:Z+(along?0:reach*.72),py=gone?base+height/2:Math.min(y+.45*height/rows,base+height);
        spray(px,py,pz,(.85+rand()*.65)*size);
        for(let k=0;k<10;k++){
          const m=part(g,leaf,colors[k%4],px+(along?.3:0)+.13*Math.sin(k),py-k*.3,pz+(along||gone?0:.3)+.14*Math.cos(k));
          m.scale.set(.27*size,.45*size,.29*size);m.rotation.z=k%2?.65:-.65;
        }
      }
    }
  }
  yield* bluff(-33,-68,51,true,h,4.1,2,.86);
  yield* bluff(-33,-119,58,false,9.5,22.5,6,3.8,retiredRear);
  retiredRear.removeFromParent();retiredRear.clear();
  // Taller crowns along the skyline, clear of the landing and cabin arc. ridge-flowers.js draws these as hibiscus;
  // they take the same numbers from the seed, in the same order, as the old sprays.
  const ridgeClumps=[];
  function ridgeClump(x,y,z,r){
    const leaves=Array.from({length:11},()=>r*(.68+.38*rand()));
    ridgeClumps.push({x,y,z,r,leaves,flowers:Array.from({length:4},()=>[x+r*(rand()-.5),z+r*(rand()-.5)])});
  }
  // The private northbound stairs look straight through the old crown.
  // Group its trunk and flowers at the west rim, preserving the seed and
  // every other placement, including the unmodified park without the climb.
  const northClimb=d.summitLayout?.climb;
  for(const [x,y,z,r] of [[-24,h,-71,2.4],[northClimb?-31.8:-28,h,-70,1.8],[-20,h,-70,1.7],[-31,h,-76,1.6],[-22,h,-111,2],[-26,h,-114,2.1]]){
    ridgeClump(x,y,z,r);ridgeClump(x+1.2,y,z+1.3,r*.7);
  }
  for(let i=0;i<8;i++)spray(-32.8,30,-70-i*3,1.65);
  // A pair of low spreading crowns, clear of the wheel and staircase.
  for(const [x,z] of [northClimb?[-32.35,-71.6]:[-26,-73],[-21,-74]]){
    beam([x,h,z],[x+.55,h+3.4,z],0x84512f,.42);
    for(let i=0;i<7;i++){
      const a=i*2.4,q=x+.55+Math.cos(a)*1.52,v=z+Math.sin(a)*1.52;
      beam([x+.35,h+2,z],[q,h+3.4,v],0x865936,.19);
      // The same twenty seed values, in the same order, and the same 1140 corners as the old lobe and its spray.
      const lift=rand(),sizes=Array.from({length:11},()=>1.9*(.68+.38*rand()));
      const blooms=Array.from({length:4},()=>[1.9*(rand()-.5),1.9*(rand()-.5)]);
      for(const {color,position,normal} of plazaCrown(i,a,lift,sizes,blooms)){
        const geo=new T.BufferGeometry();
        geo.setAttribute('position',new T.Float32BufferAttribute(position,3));
        geo.setAttribute('normal',new T.Float32BufferAttribute(normal,3));
        part(g,geo,color,q,h+3.4,v);
      }
    }
  }
  const skyline=[];
  for(let i=0;i<14;i++){
    const x=-31+4.1*i,y=31.9,z=-119;
    spray(x,y,z,2);
    // Same places, sizes and draw order from the seed as the old bare lumps.
    for(let j=0;j<4;j++)
      skyline.push({color:colors[(j+i)%4],x:x+rand()*2,y:y+rand()*2,z:z+rand()*2,w:2+rand(),h:1+rand(),d:2});
  }
  // Subtle inlaid arcs around the boarding approach, flush with the plaza.
  yield;for(const r of [9.5,10.2,16.8]){
    const arc=W.bay&&r<12?Math.asin((W.bay.end+.06)/r):0;
    const band=part(g,new T.RingGeometry(r,r+(r===10.2?.65:.16),60,1,Math.PI+arc,Math.PI-2*arc),0xd79466,W.board.x-O,9.527,W.board.z);
    band.rotation.x=-Math.PI/2;
  }
  for(const planter of W.gardens){
    const x=planter.x-O,z=planter.z;
    // Shown only until the nursery's authored planting is ready.
    for(let k=-2;k<=2;k++)spray(x+k,10.36,z,.8,nursery.backup);
  }
  yield;wheelPlanters(g,W.gardens,O,nursery);
  yield;const wheelWalls=bake(g,'Sun Wheel plaza rock walls',new T.MeshLambertMaterial({vertexColors:true}));
  yield;const wheelWallCells=yield* staticSpatialBatchSteps(wheelWalls,24);
  yield;if(wheelWalls?.geometry.attributes.position.count===174132&&wheelWallCells)
    indexStaticStoneBatch(wheelWalls,wheelWallCells);
  yield;if(wheelWalls)wheelSkyline(g,skyline,wheelWalls);
  yield;if(wheelWalls)ridgeFlowers(g,ridgeClumps,wheelWalls);
  yield;wheelWestRock(g,W.land.z);
  yield;wheelRearRock(g);
  if(W.bay)yield* terraceRelief(g,d.summitLayout.decks.t1,W.bay.grade);
  // Install the turbine turn only against the live east anchors.
  if(d.eastWall.x-O===36&&d.eastWall.z===-70.5&&d.canopy.hydro.house.z0===-119&&d.canopy.hydro.house.z1===-101.4&&d.canopy.hydro.house.top===23.4)
    parkAsset('WheelTurn',model=>{
      const wave=parent.getObjectByName('Wave Pool sandstone reveal');
      const side=model.getObjectByName('WheelTurn'),heel=model.getObjectByName('Heel');
      if(!wave?.isMesh||!wave.material.map||
         !side?.geometry?.attributes.color||!heel?.geometry?.attributes.color||
         !model.getObjectByName('Joinery')||!model.getObjectByName('Leaves'))return;
      // The exact Wave Pool rock material, at the same texels per metre.
      const Wref=d.recess.rim;
      let measured=0;
      for(let j=0;j<=14;j++){
        const a=Wref[j],b=Wref[j+1];
        measured+=Math.hypot(b[0]-a[0],b[1]-a[1])*(j===0?.36:j===14?.645:1);
      }
      const faceHeight=d.pools.wave.waterfall.top-d.wave.surface+.08;
      const pos=side.geometry.attributes.position,coords=new Float32Array(pos.count*2);
      for(let i=0;i<pos.count;i++){
        const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
        const along=x+33.65+.16*(z+118)+.06*(y-9.39)+Math.max(0,z+118)*.72;
        // Mirror back down the dry side of the atlas.
        const anchor=25.72+33.65-.16*1.60+.06*(y-9.39);
        coords[i*2]=(2*anchor-along)/measured+.183;
        const f=((y-9.39)/faceHeight+.16)%2;
        coords[i*2+1]=.25+.75*(f<1?f:2-f);
      }
      side.geometry.setAttribute('uv',new T.BufferAttribute(coords,2));
      side.material=wave.material;
      // The backing block runs the whole width. Behind the fitted rear wall, keep it clear of the joints and rim.
      const back=heel.geometry.attributes.position;
      for(let i=0;i<back.count;i++)if(back.getX(i)<27){
        back.setZ(i,Math.min(back.getZ(i),-120.4));back.setY(i,Math.min(back.getY(i),30.6));
      }
      heel.geometry.computeBoundingBox();heel.geometry.computeBoundingSphere();
      stoneSkin(heel,ROCK.high,'Retained backing',undefined,0,true);
      const upper=parent.getObjectByName('West terrace · planted sandstone');
      const cutoff=upper?.userData.turbineStart;
      if(!Number.isInteger(cutoff)||cutoff<=0||upper.geometry.index||
         cutoff>=upper.geometry.attributes.position.count)return;
      g.add(model);
      upper.geometry.setDrawRange(0,cutoff);
      // Once the permanently replaced tail has been removed, the remaining
      // prefix is the complete settled terrace mesh. Preserve that exact
      // buffer and allow the existing adaptive culling to treat it as cells.
      void trimSettledTerrace(upper,cutoff)?.then(()=>{
        if(upper.name==="West terrace · planted sandstone"&&upper.geometry.attributes.position.count===117072&&
           !upper.geometry.index&&upper.geometry.drawRange.start===0&&upper.geometry.drawRange.count===117072){
          upper.geometry.setDrawRange(0,Infinity);
          void staticSpatialBatchSliced(upper,16,"West terrace cells").then(cells=>{for(const cell of cells?.children??[])if(cell.name==='West terrace · planted sandstone cells 22,-4'&&cell.geometry.index?.count===40992){cell.userData.exactTight1216=cell.name;tightStaticFrustum(cell,true);}});
        }
      });
      // The turn replaces the procedural core for good: release its baked geometry.
      wheelCore.visible=false;wheelCore.removeFromParent();
      if(wheelCoreBake?.parent===wheelCore)wheelCoreBake.geometry.dispose();
      wheelCore.clear();
    },'wheel-shoulder-b');
}

// Decode one shared plate while the park builds. No extra GPU texture.
const statusArtwork=new Promise(resolve=>{
  const image=new Image();
  image.onload=()=>resolve(image);
  image.onerror=()=>resolve(null);
  image.src=new URL('./assets/OperationalStatus.png',import.meta.url).href;
});

// Plaza edge between the first two Summit supports east of Splash Sips.
// A single baked stand and an unlit face. No collision or separate save state.
function restorationBoard(parent,d,paving){
  const stand=group(parent,-14.34,paving,-36.30);
  stand.rotation.y=.302;
  const steel=0x243846,edge=0x416579,teal=0x147e83,brass=0xf6a633;
  const mid=3.31;
  for(const x of [-1.69,1.69]){
    box(stand,steel,x,1.87,-.16,.159,3.74,.17);
    box(stand,teal,x,1.2,-.066,.088,1.87,.028);
    box(stand,steel,x,.055,-.16,.42,.11,.40);
    box(stand,edge,x,.22,-.16,.24,.25,.245);
    for(const h of [.36,1.79])box(stand,brass,x,h,-.16,.25,.063,.25);
    for(const side of [-1,1])rod(stand,edge,x+side*.151,.123,-.16,.032,.05);
  }
  box(stand,edge,0,mid,0,5.06,2.82,.32,.094);
  box(stand,steel,0,mid,.129,5.01,2.77,.16,.066);
  for(const s of [-1,1]){
    box(stand,teal,2.527*s,mid,0,.11,1.92,.24);
    for(const t of [-1,1]){
      rod(stand,brass,2.435*s,mid+1.31*t,.214,.044,.028).rotation.x=Math.PI/2;
      box(stand,brass,s*2.07,mid+t*1.326,.211,.47,.032,.013);
    }
  }
  bake(stand,'Restoration board frame');
  const face=document.createElement('canvas');
  face.width=1440;face.height=768;
  const ctx=face.getContext('2d'),map=new T.CanvasTexture(face);
  map.colorSpace=T.SRGBColorSpace;
  const screen=part(stand,new T.PlaneGeometry(4.79,2.555),
    new T.MeshBasicMaterial({map,toneMapped:false}),0,mid,.215);
  screen.name='Splash Heights status';
  screen.castShadow=screen.receiveShadow=false;
  // The approved plate includes all five raster icons and the dry park's
  // exact labels and dashed pipes. Start each repaint from that same plate.
  const cream='#fff1d5',gold='#ffb43a',mint='#4dffca',red='#ff7768';
  function text(label,x,y,size,width,color,align='center'){
    ctx.fillStyle=color;
    ctx.font='900 '+size+'px "Avenir Next", "Arial Black", system-ui, sans-serif';
    ctx.textAlign=align;ctx.textBaseline='alphabetic';
    ctx.fillText(label,x,y,width);
  }
  function status(x,y,name,state,printed){
    if(art&&state===printed)return;
    // Knock out the whole printed dot and label, including antialiasing.
    ctx.fillStyle='#142e40';ctx.fillRect(x-2,y-30,270,38);
    if(!art)text(name,x,y-38,30,260,cream,'left');
    const color=state==='ON'||state==='RUNNING'||(state==='READY'&&printed==='LOCKED')?mint:
      state==='LOCKED'||state==='OFF'||state==='BLOCKED'?red:gold;
    ctx.fillStyle=color;ctx.beginPath();ctx.arc(x+7,y-8,7,0,Math.PI*2);ctx.fill();
    text(state,x+25,y,30,239,color,'left');
  }
  function pipe(...points){
    ctx.strokeStyle=mint;ctx.lineWidth=8;
    ctx.beginPath();ctx.moveTo(...points[0]);
    for(let i=1;i<points.length;i++)ctx.lineTo(...points[i]);
    ctx.stroke();
  }
  function feed(x,inlet){
    // Replace the closed crossbar with an adjacent stretch of tank rim.
    if(art)ctx.drawImage(art,inlet-64,508,40,10,inlet-20,508,40,10);
    pipe([inlet,512],[inlet,554],[x,554],[x,596]);
  }
  function tank(percent,gap){
    if(art&&!percent&&gap==='EMPTY')return;
    if(percent){
      // Keep the cream graduations and the opaque readout above the water.
      ctx.save();
      ctx.beginPath();ctx.moveTo(103,334);ctx.lineTo(1297,334);
      ctx.lineTo(1238,484);ctx.lineTo(162,484);ctx.closePath();
      ctx.roundRect(580,346,240,120,10);ctx.clip('evenodd');
      ctx.globalCompositeOperation='lighten';
      ctx.fillStyle='#36e7ed';ctx.fillRect(100,484-percent*1.5,1200,percent*1.5);
      ctx.restore();
    }
    ctx.fillStyle='#0c2030';
    if(art&&!percent)ctx.fillRect(588,429,224,30);
    else{
      ctx.fillRect(588,355,224,104);
      text(percent+'%',700,424,78,214,cream);
    }
    text(gap,700,451,25,215,gap==='EMPTY'?gold:mint);
  }
  function draw({palm,works,canopy,slide,wheel,percent,gap,powered}){
    ctx.lineCap=ctx.lineJoin='round';
    if(art)ctx.drawImage(art,0,0);
    else{
      // A failed local asset must not stop rendering or hide live readings.
      ctx.fillStyle='#0b1c2c';ctx.fillRect(0,0,1440,768);
      text('OPERATIONAL STATUS',720,77,60,900,gold);
      text('CASCADE LAGOON',700,310,44,660,cream);
      ctx.fillStyle='#193445';ctx.fillRect(100,334,1200,150);
    }
    status(307,196,'SUMMIT SLIDE',slide,'LOCKED');
    status(942,196,'FERRIS WHEEL',wheel,'LOCKED');
    status(161,684,'PALM RIVER',palm,'OFF');
    status(610,684,'FILTER WORKS',works,'NO POWER');
    status(1079,684,'CANOPY COURT',canopy,'BLOCKED');
    tank(percent,gap);
    if(slide!=='LOCKED')pipe([397,220],[397,241],[554,241],[554,260]);
    if(palm==='ON')feed(251,360);
    if(works==='ON')feed(700,700);
    if(canopy==='ON')feed(1169,1040);
    if(powered){
      pipe([1229,167],[1384,167],[1384,354]);
      pipe([1384,460],[1384,647],[1365,647]);
      ctx.save();ctx.translate(1384,407);ctx.rotate(-Math.PI/2);
      ctx.fillStyle='#102638';ctx.fillRect(-46,-14,92,28);
      text('POWER',0,6,19,88,mint);ctx.restore();
    }
    map.needsUpdate=true;
  }
  // Precompute labels so even a half-wired park can idle without allocating text.
  const wired=Array.from({length:d.works.units.length+1},(_,i)=>i+'/'+d.works.units.length+' WIRED');
  const clear=Array.from({length:8},(_,mask)=>{
    const n=(d.canopy.outlets||[]).reduce((count,o)=>count+Number(!!(mask&o.bit)),0);
    return n?n+'/'+d.canopy.outlets.length+' CLEAR':'BLOCKED';
  });
  const connected=(n,u)=>n+Number(u.connected);
  // Track state every frame, but paint the high-resolution status canvas
  // only just before it is submitted to a camera. Offscreen fill ticks
  // coalesce; the first visible frame always shows the latest state.
  let pending=false,art; // undefined while loading, null only on error
  // Never submit an undecoded image or flash the printed dry state on a
  // restored park. A late load dirties the face without painting offscreen.
  screen.visible=false;
  statusArtwork.then(image=>{
    art=image;
    screen.visible=pending;
  });
  screen.onBeforeRender=()=>{
    if(pending&&art!==undefined){pending=false;draw(screen.userData)}
  };
  return ()=>{
    const c=d.canopy,h=c.hydro,w=d.works,level=d.water.surface,full=d.levels[2],target=d.target();
    const palm=d.pumps>=1?'ON':d.valves[0].ready?'READY':'OFF';
    // The Works shot charges the gallery before its contribution reaches the Gap.
    const works=w.online?(target>d.levels[1]?'ON':'STARTING'):
      !d.turbineOn?'NO POWER':w.cleared?'READY':w.tripped?'TRIPPED':wired[w.units.reduce(connected,0)];
    const canopy=d.pumps>=2?'ON':c.open?'FILLING':clear[c.mask];
    const percent=level>=full?100:Math.min(99,Math.round(level/full*100));
    const gap=level<target?'FILLING':level>=full?'FULL':level>0?'PARTIAL':'EMPTY';
    // Match rideWheel's live decks and the Summit entry predicate, including legacy parks.
    const wheel=h.wheel.speed>.002?'RUNNING':h.q>0?'STARTING':'LOCKED';
    const slide=d.sliding?.orange?'RUNNING':d.orange.canBoard()?'READY':'LOCKED';
    // A coasting wheel can still be RUNNING after the drive cuts out.
    const powered=h.q>0;
    const old=screen.userData;
    if(old.palm!==palm||old.works!==works||old.canopy!==canopy||old.gap!==gap||
       old.percent!==percent||old.wheel!==wheel||old.slide!==slide||old.powered!==powered){
      screen.userData={palm,works,canopy,gap,percent,wheel,slide,powered};
      pending=true;screen.visible=art!==undefined;
    }
  };
}

// All art is local to a mouth (+Z downstream). The simulation owns the only
// clock for breaking the seal. Restoring a cleared outlet gives jam=1 directly.
function courtSources(live,cn,mouths,headwall,mayShow){
  const film=courtFilm();
  const bays=mouths.map(mouth=>{
    const {o,length,px,pz}=mouth;
    const h=o===cn.culvert?o.y+o.r:24.05;
    headwall(o,h);
    const frame=group(live,px,0,pz);frame.rotation.y=o.yaw||0;frame.name=o.name+' culvert mouth';
    const cover=group(frame,0,h,0),water=courtJet(frame,h,length,film);
    // Render-only bay and inner animated fractures. Visibility is set by
    // the existing conservative bounds and jam state; explicit world
    // queries for mayShow remain unaffected.
    const sleep=o=>{o.updateMatrixWorld=function(force){if(this.visible)T.Group.prototype.updateMatrixWorld.call(this,force)};return o};
    sleep(frame);sleep(cover);

    const banked=group(frame,0,h,0);
    const sn=Math.sin(frame.rotation.y),cs=Math.cos(frame.rotation.y);
    const bed=(x,z)=>cn.geom.groundAt(px+cs*x+sn*z,pz-sn*x+cs*z)-h;
    // Lightweight substitute while the single optional export is in flight.
    const spare=group(cover);
    const tint=[0x77482b,0x49646a,0x975940][mouths.findIndex(m=>m.o===o)];
    for(let i=0;i<7;i++){
      const a=i*2.4,r=i?1.86:0;
      const piece=part(spare,new T.DodecahedronGeometry(1.3),tint,
        r*Math.sin(a),r*Math.cos(a),.37);
      piece.scale.z=.48;
      const chunk=piece.clone();
      banked.add(chunk);
      courtShard(chunk,i,bed)(1.6);
    }
    bake(spare).castShadow=false;
    bake(banked).castShadow=false;
    let split;
    async function mount(pieces,slice){
      // Stage the intact and settled meshes offscreen. The procedural
      // jams stay live until the complete replacement for this bay is ready.
      const whole=new T.Group(),shards=new T.Group(),settled=new T.Group();
      settled.position.y=h;
      whole.name='Sealed '+o.name;shards.name='Fracture '+o.name;settled.name='Settled '+o.name;
      sleep(shards);
      const batches=new Map();
      const tracks=[];
      for(const [i,mesh] of pieces.entries()){
        if(slice.needed())await slice();
        const track=courtShard(mesh,i,bed),mat=mesh.material;
        if(!batches.has(mat))batches.set(mat,{intact:[],rubble:[]});
        const batch=batches.get(mat);
        shards.add(mesh);
        mesh.updateMatrix();
        batch.intact.push(mesh.geometry.clone().applyMatrix4(mesh.matrix));
        track(1.6);
        mesh.updateMatrix();
        batch.rubble.push(mesh.geometry.clone().applyMatrix4(mesh.matrix));
        tracks.push(track);
      }
      for(const [mat,{intact,rubble}] of batches){
        let sealed=null;
        for(const [parent,list] of [[whole,intact],[settled,rubble]]){
          if(slice.needed())await slice();
          const fixed=new T.Mesh(mergeGeometries(list),mat),g=fixed.geometry;
          // Both merged meshes are rigid, and only their transforms/visibility
          // differ afterward. Share colour and index only when their whole
          // buffers and metadata match exactly; position/normal stay local.
          if(sealed){
            const same=(a,b)=>{
              if(!a||!b||a.isInterleavedBufferAttribute||b.isInterleavedBufferAttribute||a.itemSize!==b.itemSize||a.normalized!==b.normalized||a.usage!==b.usage||a.array.constructor!==b.array.constructor||a.array.byteLength!==b.array.byteLength)return false;
              const x=new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength),y=new Uint8Array(b.array.buffer,b.array.byteOffset,b.array.byteLength);
              for(let i=0;i<x.length;i++)if(x[i]!==y[i])return false;
              return true;
            };
            if(same(sealed.attributes.color,g.attributes.color))g.setAttribute('color',sealed.attributes.color);
            if(same(sealed.index,g.index))g.setIndex(sealed.index);
          }else sealed=g;
          fixed.receiveShadow=true;parent.add(fixed);
          for(const geo of list)geo.dispose();
        }
      }
      cover.add(whole,shards);frame.add(settled);
      for(const fallback of [spare,banked]){
        fallback.removeFromParent();
        fallback.children[0].geometry.dispose();
        fallback.children[0].material.dispose();
      }
      split=j=>{
        whole.visible=j===0;
        shards.visible=j>0&&j<1;
        settled.visible=j===1;
        if(shards.visible)for(const fly of tracks)fly(j*1.6);
      };
      split(o.jam);
      cover.visible=o.jam<1;
    }
    const bounds=new T.Sphere(new T.Vector3(0,h-1,3),9);
    return {o,mount,draw(t,camera){
      const j=o.jam;
      frame.visible=mayShow(camera,frame,bounds);
      if(!frame.visible)return;
      cover.visible=j<1;
      const base=Math.max(o.y,mouth.level); // the height drawn here
      if(split)split(j);
      else{
        spare.visible=j<.15;
        banked.visible=j>=.15;
      }
      water(j,t,base);
    }};
  });
  parkAsset('CourtJams',art=>{
    const sets=bays.map(b=>art.children.filter(m=>m.name.startsWith(b.o.name+'_')));
    if(!sets.every(list=>list.length&&list.every(m=>m.isMesh&&m.geometry.attributes.color&&m.material.isMeshStandardMaterial)))return;
    const trace=globalThis.__assetTrace;
    if(trace)trace.pending++;
    void (async()=>{
      let start=performance.now();
      const mark=()=>{const end=performance.now();if(trace){trace.events.push({name:'CourtJams fit',phase:'install',start,end,ms:end-start});if(trace.events.length>600)trace.events.shift()}};
      const slice=async()=>{mark();await new Promise(resolve=>setTimeout(resolve,0));start=performance.now()};
      slice.needed=()=>performance.now()-start>=5;
      await slice();
      for(let i=0;i<bays.length;i++){await bays[i].mount(sets[i],slice);if(slice.needed())await slice()}
      mark();
    })().catch(error=>{if(trace)trace.failures.push({name:'CourtJams fit',error:String(error).slice(0,120)});console.warn('Keeping remaining procedural Court jams',error)}).finally(()=>{if(trace)trace.pending--});
  },'0.558.0-dev');
  return (t,camera)=>{
    film.offset.y=-t*1.32;
    for(const bay of bays)bay.draw(t,camera);
  };
}

export function courtShard(mesh,i,bed){
  const home=mesh.position.clone(),original=mesh.quaternion.clone();
  const light=/Leaf|Moss|Kelp/.test(mesh.name),heavy=/Rubble|Boulder|Brick|Basalt/.test(mesh.name);
  const phi=i*2.39996,side=Math.sign(home.x+.61*Math.cos(phi))||1;
  const lag=.016+.046*Math.hypot(home.x,home.y)+.023*(1+Math.sin(phi));
  const dx=side*(.45+.65*(.5+.5*Math.cos(phi)));
  const dz=(heavy?2.4:3.1)+.79*Math.sin(phi*3)+(light?.55:0);
  const loft=(light?.88:heavy?.31:.57)+.19*Math.cos(phi*2);
  const rotation=(light?3.8:heavy?1.8:2.65)+.82*Math.cos(phi*3);
  const axis=new T.Vector3(.65*Math.cos(phi),.51*Math.sin(phi),side*.83).normalize();
  const points=mesh.geometry.attributes.position;
  // UV and normal seams duplicate the same support positions many times.
  // The exact same maximum bed height is obtained from each unique point.
  let supportVersion=-1,supportIndices=[];
  function supportVertices(){
    if(supportVersion===points.version)return supportIndices;
    const seen=new Set(),indices=[];
    for(let k=0;k<points.count;k++){
      const key=points.getX(k)+','+points.getY(k)+','+points.getZ(k);
      if(!seen.has(key)){seen.add(key);indices.push(k)}
    }
    supportIndices=indices;supportVersion=points.version;return indices;
  }
  const point=new T.Vector3(),spin=new T.Quaternion(),lieFlat=new T.Quaternion();
  const flat=/Trunk|Fork|Log/.test(mesh.name);
  if(flat){
    mesh.geometry.computeBoundingBox();
    const size=mesh.geometry.boundingBox.getSize(new T.Vector3()).multiply(mesh.scale);
    const long=new T.Vector3(size.x>=size.y&&size.x>=size.z?1:0,
      size.y>size.x&&size.y>=size.z?1:0,size.z>size.x&&size.z>size.y?1:0).applyQuaternion(original);
    const heading=new T.Vector3(Math.cos(phi),.11*Math.sin(phi*2),Math.sin(phi)).normalize();
    lieFlat.setFromUnitVectors(long,heading).multiply(original);
  }

  return age=>{
    const t=Math.max(0,age-lag);
    if(!t){mesh.position.copy(home);mesh.quaternion.copy(original);return}
    const fallTime=light?.99:heavy?.77:.87;
    const fall=Math.min(1,t/fallTime),after=Math.max(0,t-fallTime);
    const roll=.16*T.MathUtils.smoothstep(after,0,.36);
    const advance=fall+roll;
    mesh.position.set(home.x+dx*advance,home.y,home.z+dz*advance);
    spin.setFromAxisAngle(axis,advance*rotation);
    mesh.quaternion.copy(original).premultiply(spin);
    if(flat)mesh.quaternion.slerp(lieFlat,T.MathUtils.smoothstep(after,0,.38));
    const ground=bed(mesh.position.x,mesh.position.z);
    let base=ground;
    // Fit the rotated footprint to the actual bed. No water level in the pose.
    for(const k of supportVertices()){
      point.fromBufferAttribute(points,k).multiply(mesh.scale).applyQuaternion(mesh.quaternion);
      const support=bed(mesh.position.x+point.x,mesh.position.z+point.z)-point.y;
      base=Math.max(base,support);
    }
    const bounce=(heavy?.1:.17)*Math.sin(Math.PI*Math.min(1,after/.29));
    const transfer=Math.max(0,home.y-base)*(1-fall*fall);
    mesh.position.y=base+transfer+4*loft*fall*(1-fall)+bounce;
  };
}

// Seamless streaks run along a solid, curved jet. Broad blue folds under
// finer broken highlights keep the water legible from the far combat pad.
function courtFilm(){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#46cdde';ctx.fillRect(0,0,256,256);
  for(let i=0;i<136;i++){
    const x=i*79%256,y=i*91%256,len=i<40?80+i%42:14+i%44;
    ctx.fillStyle=i<40?(i%2?'#078abb77':'#9cffff98'):i%3?'#e2ffffb5':'#fffffffa';
    for(const dx of [-256,0,256])for(const dy of [-256,0,256]){
      ctx.beginPath();ctx.ellipse(x+dx,y+dy,i<40?5+i%5:1.05+i%2,len*.5,.066*Math.sin(i),0,Math.PI*2);ctx.fill();
    }
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  map.wrapS=map.wrapT=T.RepeatWrapping;
  return map;
}
function courtJet(frame,h,length,film){
  const flow=group(frame);flow.name='Culvert stream';flow.visible=false;
  const lip=h-.18,run=length*.966,rows=26,sides=32,xyz=[],rgb=[],uv=[],idx=[];
  // Keep the original collar. Stepped inner rings darken towards the throat.
  const reveal=group(frame,0,h,0);
  for(const [i,c] of [0x253b42,0x182d35,0x10252d].entries()){
    part(reveal,new T.RingGeometry(2.89-i*.143,3.039-i*.143,40),c,0,0,.125-i*.035);
  }
  bake(reveal).castShadow=false;
  const depth=[],crest=[];
  for(let k=0;k<=rows;k++){
    const f=k/rows;
    for(let i=0;i<=sides;i++){
      const a=Math.PI*2*i/sides,c=Math.cos(a),s=Math.sin(a);
      const fold=.046*Math.cos(a*8+8*f)+.052*Math.sin(a*11-f*5);
      const shade=(.54+.46*Math.max(0,s)+.14*Math.sin(a*7+.8*f))*(.57+.43*Math.min(1,f*5));
      const width=(2.29-.94*f+.24*f*f+fold)*(1+.23*Math.min(s,0)*(1-f));
      xyz.push(c*width,0,run*f+.036);
      depth.push(Math.pow((1-s)*.5,1.45));crest.push(fold);
      rgb.push(shade*.7,shade,Math.min(1,shade*1.1));
      uv.push(2*i/sides+.013*Math.sin(6*f+i*Math.PI/8),.84*f);
      const n=k*(sides+1)+i;
      if(k&&i)idx.push(n-sides-2,n-sides-1,n,n-sides-2,n,n-1);
    }
  }
  const geo=new T.BufferGeometry();
  for(const [name,data,n] of [['position',xyz,3],['color',rgb,3],['uv',uv,2]])
    geo.setAttribute(name,new T.Float32BufferAttribute(data,n));
  geo.setIndex(idx);
  geo.boundingSphere=new T.Sphere(new T.Vector3(0,-2,run/2),6);
  const positions=geo.attributes.position.setUsage(T.DynamicDrawUsage);
  let prevDrop=-1,prevPush=-1;
  function bend(drop,push){
    if(drop===prevDrop&&push===prevPush)return;
    prevDrop=drop;prevPush=push;
    for(let k=0,n=0;k<=rows;k++){
      const f=k/rows,sag=drop*f*f,thickness=.89+1.61*(1-f)**4+.32*push;
      for(let i=0;i<=sides;i++,n++)
        positions.setY(n,push*.32*(1-f*f)-sag-depth[n]*thickness+crest[n]);
    }
    positions.needsUpdate=true;
  }
  const sheet=new T.Mesh(geo,new T.MeshBasicMaterial({map:film,vertexColors:true,side:T.DoubleSide}));
  sheet.position.y=lip;flow.add(sheet);
  const pools=new T.InstancedMesh(new T.DodecahedronGeometry(1),new T.MeshBasicMaterial(),88);
  pools.name='Culvert impact';pools.boundingSphere=new T.Sphere(new T.Vector3(0,h-1,run),10);flow.add(pools);
  const dummy=new T.Object3D(),white=new T.Color(0xdbf9ff),blue=new T.Color(0x83d6e5);
  for(let i=0;i<pools.count;i++)pools.setColorAt(i,i%3?white:blue);
  let count;
  function bead(x,y,z,r,v,d,tilt=0){
    dummy.position.set(x,y,z);dummy.scale.set(r,v,d);dummy.rotation.set(tilt,0,0);
    dummy.updateMatrix();pools.setMatrixAt(count++,dummy.matrix);
  }
  const rings=[];
  for(let i=0;i<2;i++){
    const ring=new T.Mesh(new T.RingGeometry(.933,1,36),new T.MeshBasicMaterial({
      color:0xdaffff,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true}));
    ring.rotation.x=-Math.PI*.5;ring.renderOrder=3;flow.add(ring);rings.push(ring);
  }
  return (jam,time,base)=>{
    const age=jam*1.6-.155;
    flow.visible=age>0;
    if(!flow.visible)return;
    const head=Math.min(1,age/.46),surge=jam===1?0:Math.sin(Math.PI*Math.min(1,age/1.42))**2;
    const drop=lip-base+.09;
    sheet.scale.set(Math.min(1,.28+age*3.3)*(1+.16*surge+.019*Math.sin(time*7)),1,1);
    bend(drop,surge);
    geo.setDrawRange(0,sides*6*Math.ceil(rows*head));
    count=0;
    // The first white pressure front travels continuously from lip to pool.
    if(head<1){
      for(let i=0;i<19;i++){
        const a=i*2.4,r=.23+.14*Math.sin(i*7+time*12);
        bead((i-9)*.19*sheet.scale.x,sheet.position.y-drop*head*head-.3+r*Math.sin(a),
          run*head+.15*Math.cos(a),r,r*1.4,r*1.6);
      }
    }
    if(jam<1){
      for(let i=0;i<26;i++){
        const f=Math.max(0,age-(i%7)*.035),a=i*2.4;
        const y=lip-.36+(.8+4.1*Math.sin(a))*f-8*f*f;
        if(y<=base||!f)continue;
        const r=(.066+.052*Math.cos(a*7))*(1-f*.7);
        bead(Math.cos(a)*(1+3.6*f),y,.24+(5.6+2.4*Math.sin(i))*f,r,r,3*r,.28+f);
      }
    }
    for(let i=0;i<rings.length;i++){
      const r=rings[i];r.visible=head===1;
      if(!r.visible)continue;
      const u=(time*.88+.5*i)%1;
      r.position.set(0,base+.038+i*.008,run+.54+u*.3);
      r.scale.set(1.52+u*1.27,.46+1.34*u,1);r.material.opacity=.72*(1-u);
    }
    if(head===1){
      const lift=1+surge*1.47;
      for(let i=0;i<24;i++){
        const a=i*2.4,b=i*3.7+time*5,r=.31+.095*Math.cos(b);
        bead((i%12-5.5)*.313*(1+.14*surge),base+.066+.09*Math.sin(b),
          run+(i<12?.1:.61)+.21*Math.sin(a),r*1.28,r*(i<12?.86:.45)*lift,r*1.48);
      }
      for(let i=0;i<32;i++){
        const u=(time*(1.28+i%6*.14)+i*.618)%1,f=u*(1-u),s=i%2?-1:1;
        const r=(.061+.045*Math.sin(i*7))*(1-u*u);
        bead(s*(.16+i%8*.21+.99*u),base+.055+f*(1.55+i%5*.92)*lift,
          run+.18+u*(1.9+.77*Math.cos(i*5)),r,r*(1.35+Math.abs(.5-u)*1.7),r,.3+u*2.4);
      }
    }
    pools.count=count;pools.instanceMatrix.needsUpdate=true;
  };
}

// The final open run lies between the climb jets and the separate launch lip.
function summitHoops(parent,leg){
  const crest=leg.track.reduce((best,q,i)=>q.y>leg.track[best].y?i:best,0);
  const first=crest*leg.length/(leg.track.length-1)+1.45;
  const last=leg.length-14;
  const count=1+Math.round((last-first)/2);
  parkAsset('SummitHoop',art=>{
    const kit=group(parent);
    kit.name='Summit descent hoops';
    const stations=[];
    for(let i=0;i<count;i++){
      const u=T.MathUtils.lerp(first,last,i/(count-1))/leg.length;
      const q=leg.path(u),ahead=leg.path(u+.001),behind=leg.path(u-.001);
      // Match the shell sweep exactly at both clamp centres. Pitch the
      // arch into the descent, with the bank taken from the flume lips.
      const across=new T.Vector3(Math.cos(q.face),.26*q.bank,-Math.sin(q.face));
      const along=new T.Vector3(ahead.x-behind.x,ahead.y-behind.y,ahead.z-behind.z).normalize();
      const up=new T.Vector3().crossVectors(along,across).normalize();
      const matrix=new T.Matrix4().makeBasis(across,up,along);
      stations.push(matrix.setPosition(q.x,q.y+1.13,q.z));
    }
    for(const name of ['Arch','Clamps','Ferrules']){
      const part=art.getObjectByName(name);
      const batch=new T.InstancedMesh(part.geometry,part.material,count);
      batch.name='Summit '+name;
      batch.receiveShadow=true;
      batch.castShadow=name==='Arch';
      stations.forEach((matrix,i)=>{
        batch.setMatrixAt(i,matrix);
        if(name==='Arch')batch.setColorAt(i,new T.Color(i%2?0xffbc12:0xff4217));
      });
      kit.add(batch);
      staticInstanceBatch(batch,18);
    }
  });
}


// Run the identical ordered builder. Only startup yields; diagnostic/direct fallback stays synchronous.
export function greyboxView(...args){const build=buildGreyboxView(...args);for(;;){const next=build.next();if(next.done)return next.value}}
export async function greyboxViewAsync(...args){
  const build=buildGreyboxView(...args);let release;
  const gate=new Promise(resolve=>{release=resolve});globalThis.__parkBuildGate=gate;
  try{
    // A posted task yields to input/painting without the nested timer clamp.
    // Keep a real task boundary and retain the time budget.
    const channel=typeof MessageChannel==='function'?new MessageChannel():null;
    let waiting=null,sequence=0;
    if(channel)channel.port1.onmessage=event=>{if(waiting?.id===event.data)waiting.done()};
    const yieldTask=()=>new Promise(resolve=>{
      // Some occluded WebKit views suspend posted messages. A bounded timer
      // fallback prevents the world-build gate from remaining open forever.
      // An ID prevents a late post from waking a later slice.
      const id=++sequence;
      let timer=null;
      const done=()=>{
        if(waiting?.id!==id)return;
        waiting=null;clearTimeout(timer);resolve();
      };
      waiting={id,done};
      timer=setTimeout(done,channel?60:0);
      if(typeof globalThis.scheduler?.yield==='function'){
        globalThis.scheduler.yield().then(done,done);
      }else if(channel)channel.port2.postMessage(id);
    });
    let slice=performance.now();
    try{
      for(;;){
        const next=build.next();if(next.done)return next.value;
        if(performance.now()-slice>=7){
          await yieldTask();slice=performance.now();
        }
      }
    }finally{channel?.port1.close();channel?.port2.close()}
  }finally{if(globalThis.__parkBuildGate===gate)delete globalThis.__parkBuildGate;release()}
}
