import type * as THREE_NS from "three";

type Three = typeof THREE_NS;

const MODEL = "/models/cessna-172-v2.glb";

// The hero and the landing both fly this aircraft, so it is downloaded and parsed once and cloned.
let parsed: Promise<THREE_NS.Group> | null = null;
function parse() {
  parsed ??= (async () => {
    const [{ GLTFLoader }, { MeshoptDecoder }, response] = await Promise.all([
      import("three/examples/jsm/loaders/GLTFLoader.js"),
      import("three/examples/jsm/libs/meshopt_decoder.module.js"),
      fetch(MODEL),
    ]);
    if (!response.ok) throw new Error(`Cessna model request failed: ${response.status}`);
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    return (await loader.parseAsync(await response.arrayBuffer(), "/models/")).scene;
  })().catch((error) => { parsed = null; throw error; }); // let a later call try again
  return parsed;
}

/** Load the saved assembly mesh converted from the supplied SolidWorks Cessna 172 model. */
export async function loadCessna172(THREE: Three) {
  const plane = new THREE.Group();
  plane.name = "Cessna 172 SolidWorks assembly";
  plane.add((await parse()).clone(true));
  const prop = plane.getObjectByName("propeller");
  if (!prop) throw new Error("The Cessna assembly is missing its propeller pivot");
  return { plane, prop };
}

/** Frees GPU copies of the shared geometry and materials; three uploads them again if they're still in use. */
export function disposeFlightModel(THREE: Three, root: THREE_NS.Object3D) {
  const geometries = new Set<THREE_NS.BufferGeometry>();
  const materials = new Set<THREE_NS.Material>();
  const textures = new Set<THREE_NS.Texture>();
  root.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    geometries.add(object.geometry);
    for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
      materials.add(material);
      for (const value of Object.values(material)) if (value instanceof THREE.Texture) textures.add(value);
    }
  });
  geometries.forEach((geometry) => geometry.dispose());
  materials.forEach((material) => material.dispose());
  textures.forEach((texture) => texture.dispose());
}
