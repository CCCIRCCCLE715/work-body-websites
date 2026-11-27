import {Euler,Quaternion,Vector3,MathUtils} from './three.module.js';
export function createLookRig(head,eyes){
  const headRest=head.quaternion.clone(),eyeRest=eyes.map(eye=>eye.quaternion.clone());
  const eyeRestInverse=eyeRest.map(q=>q.clone().invert());
  const turn=new Quaternion(),parentInverse=new Quaternion(),euler=new Euler(0,0,0,'YXZ'),direction=new Vector3();
  head.updateWorldMatrix(true,true);
  const restCenter=eyes.reduce((sum,eye)=>sum.add(eye.getWorldPosition(new Vector3())),new Vector3()).divideScalar(eyes.length);
  const restTarget=restCenter.add(new Vector3(0,0,100).applyQuaternion(head.getWorldQuaternion(new Quaternion())));
  const gazeTarget=restTarget.clone(),target={x:0,y:0};
  const state={yaw:0,pitch:0,eyes:eyes.map(()=>({yaw:0,pitch:0}))};
  let enabled=true;
  return {
    target(x,y,point){target.x=MathUtils.clamp(x,-1,1);target.y=MathUtils.clamp(y,-1,1);gazeTarget.copy(point);},
    reset(){target.x=target.y=0;gazeTarget.copy(restTarget);},
    setEnabled(value){
      enabled=value;
      if(!value){
        target.x=target.y=state.yaw=state.pitch=0;gazeTarget.copy(restTarget);
        head.quaternion.copy(headRest);
        eyes.forEach((eye,i)=>{eye.quaternion.copy(eyeRest[i]);state.eyes[i].yaw=state.eyes[i].pitch=0;});
      }
    },
    state,gazeTarget,
    update(dt){
      if(!enabled)return;
      const headRate=1-Math.exp(-dt/.18),eyeRate=1-Math.exp(-dt/.10);
      const yaw=target.x*MathUtils.degToRad(30),pitch=target.y*MathUtils.degToRad(target.y<0?20:16);
      state.yaw+=(yaw-state.yaw)*headRate;state.pitch+=(pitch-state.pitch)*headRate;
      head.quaternion.copy(headRest).multiply(turn.setFromEuler(euler.set(state.pitch,state.yaw,0)));
      head.updateWorldMatrix(true,true);
      eyes.forEach((eye,i)=>{
        direction.copy(gazeTarget).sub(eye.getWorldPosition(new Vector3()));
        eye.parent.getWorldQuaternion(parentInverse).invert();
        direction.applyQuaternion(parentInverse).applyQuaternion(eyeRestInverse[i]);
        const yaw=MathUtils.clamp(Math.atan2(direction.x,direction.z),-Math.PI/3.6,Math.PI/3.6);
        const pitch=MathUtils.clamp(-Math.atan2(direction.y,Math.hypot(direction.x,direction.z)),-Math.PI/4,Math.PI/4);
        turn.copy(eyeRest[i]).multiply(new Quaternion().setFromEuler(euler.set(pitch,yaw,0)));
        eye.quaternion.slerp(turn,eyeRate);
        euler.setFromQuaternion(eyeRestInverse[i].clone().multiply(eye.quaternion),'YXZ');
        state.eyes[i].yaw=euler.y;state.eyes[i].pitch=euler.x;
      });
    }
  };
}
