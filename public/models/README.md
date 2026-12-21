# Cessna 172 model

Converted from the user-supplied `cessna+172.rar` SolidWorks assembly: `Assem1.SLDASM`, `cessna 172.SLDPRT`, `Propeller.SLDPRT`, `wheel 1.SLDPRT`, and `wheel 2.SLDPRT`.

The GLB retains the saved display-mesh geometry, normals, face appearances, and assembly placements, including both instances of the main wheels. The assembly is oriented with the nose toward −Z and Y up, and scaled uniformly to an 11 m wingspan for the website's scene. The propeller is a separate node with its pivot on the shaft.

68,118 triangles; four reusable meshes and five placed component nodes. The archive's external teak/walnut bitmaps were not included, so the propeller uses matching wood colours with subtle vertex-colour grain. Other materials follow the saved paint, glazing, metal, and rubber appearances, with the candy-apple paint finish calibrated to the supplied rendered reference.

Local conversion used the display-cache reader from https://github.com/XRTC5/sldprt-export and Three.js GLTFExporter. The resulting GLB is self-contained and makes no external texture requests.

The lower door panels were exported white, cutting a white block through the red belly. They are repainted to follow the livery: the cabin and baggage door panels below the belly line are red, and the cabin door's upper panel is cut along the pinstripe's edges (y = 0.033 to 0.063) so the stripe runs across it. Door seams are unchanged.

The export also wound the lower fuselage sides (everything below the belly line, doors included) inward, with inward normals, so from outside those faces were culled and you saw the inside of the far side through the plane, which made the lower door outlines look detached from the upper ones. Each welded surface is now oriented consistently and turned to face outward (decided by ray parity), flipping 15,558 faces and their normals; nothing else changed. `cessna-172.webp` is a still of the same model in its opening pose, used when the browser has no WebGL.

`cessna-172-v2.glb` is that model compressed with `gltf-transform meshopt --level medium`, taking the download from 2.8 MB to 0.9 MB. The uncompressed original is in git history as `cessna-172.glb`. `landing.webp` is the last frame of the landing, shown when the browser has no WebGL.
