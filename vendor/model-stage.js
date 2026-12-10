import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';

const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
class ModelStage extends HTMLElement{
  static observedAttributes=['src'];
  constructor(){super();this.attachShadow({mode:'open'}).innerHTML=`<style>:host{display:block;position:relative;min-height:320px;contain:layout paint}canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:pan-y;cursor:grab}canvas:active{cursor:grabbing}.load{position:absolute;inset:0;display:grid;place-items:center;font:600 11px system-ui;letter-spacing:.14em;text-transform:uppercase;color:currentColor;opacity:.55;transition:opacity .35s}.load.done{opacity:0;pointer-events:none}@media(prefers-reduced-motion:reduce){canvas{cursor:default}}</style><div class=load>Cargando objeto 3D</div>`}
  connectedCallback(){if(this.ready)return;this.ready=1;this.init()}
  attributeChangedCallback(){if(this.ready&&this.renderer)this.load()}
  async init(){
    const canvas=document.createElement('canvas');this.shadowRoot.prepend(canvas);this.canvas=canvas;
    const r=this.renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});r.setPixelRatio(Math.min(devicePixelRatio,1.6));r.outputColorSpace=THREE.SRGBColorSpace;r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=1.15;
    const sc=this.scene=new THREE.Scene(),pm=new THREE.PMREMGenerator(r);sc.environment=pm.fromScene(new RoomEnvironment(),.04).texture;pm.dispose();
    sc.add(new THREE.HemisphereLight(0xffffff,0x33271e,1.8));const key=new THREE.DirectionalLight(0xfff1dd,2.4);key.position.set(4,5,5);sc.add(key);const rim=new THREE.DirectionalLight(0x9bbcff,1.1);rim.position.set(-4,1,-3);sc.add(rim);
    this.root=new THREE.Group();sc.add(this.root);this.camera=new THREE.PerspectiveCamera(30,1,.01,100);this.camera.position.set(0,0,3.5);
    new ResizeObserver(()=>this.resize()).observe(this);this.resize();
    let down=false,last=0;canvas.onpointerdown=e=>{if(reduced)return;down=true;last=e.clientX;canvas.setPointerCapture(e.pointerId)};canvas.onpointermove=e=>{if(!down)return;this.y+=(e.clientX-last)*.012;last=e.clientX};canvas.onpointerup=canvas.onpointercancel=()=>down=false;
    this.visible=true;new IntersectionObserver(es=>{this.visible=es[0].isIntersecting},{rootMargin:'200px'}).observe(this);await this.load();this.animate();
  }
  resize(){if(!this.renderer)return;const w=this.clientWidth,h=this.clientHeight;if(!w||!h)return;this.renderer.setSize(w,h,false);this.camera.aspect=w/h;this.camera.updateProjectionMatrix()}
  async load(){
    const src=this.getAttribute('src');if(!src)return;const token=this.token={};this.shadowRoot.querySelector('.load').classList.remove('done');
    try{const gltf=await new GLTFLoader().loadAsync(src);if(token!==this.token)return;this.root.clear();const o=gltf.scene,b=new THREE.Box3().setFromObject(o),c=b.getCenter(new THREE.Vector3()),s=b.getSize(new THREE.Vector3()),m=Math.max(s.x,s.y,s.z);o.position.sub(c);o.scale.setScalar(2/m);o.traverse(x=>{if(x.isMesh){x.castShadow=false;x.receiveShadow=false;x.material.side=THREE.DoubleSide}});this.root.add(o);this.y=+(this.getAttribute('yaw')||0)*Math.PI/180;this.root.rotation.x=+(this.getAttribute('pitch')||0)*Math.PI/180;this.shadowRoot.querySelector('.load').classList.add('done');this.dispatchEvent(new CustomEvent('model-ready'))}catch(e){this.shadowRoot.querySelector('.load').textContent='Objeto 3D no disponible';console.error(e)}
  }
  animate(){requestAnimationFrame(()=>this.animate());if(!this.visible)return;if(!reduced)this.y+=(+(this.getAttribute('speed')||.12))*Math.PI/180;this.root.rotation.y+=(this.y-this.root.rotation.y)*.09;this.renderer.render(this.scene,this.camera)}
}
customElements.define('model-stage',ModelStage);
