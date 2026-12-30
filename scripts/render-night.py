"""Run scripts/export-fins.mjs, then blender -b --factory-startup -P scripts/render-night.py.
Pack the temporary transparent render with node scripts/pack-night.mjs.
"""
from pathlib import Path
import sys
import tempfile
import bpy
import numpy as np
from mathutils import Vector, Matrix

root = Path(__file__).resolve().parents[1]
args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
size = int(args[0]) if args else 1600
samples = int(args[1]) if args else 96
pitch = float(args[2]) if len(args)>2 else -1.04
metal = float(args[3]) if len(args)>3 else .56

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
cycles = bpy.context.preferences.addons['cycles'].preferences
if 'OPTIX' in {item[0] for item in cycles.get_device_types(bpy.context)}:
    cycles.compute_device_type = 'OPTIX'
    cycles.get_devices()
    for device in cycles.devices:
        device.use = device.type == 'OPTIX'
    if any(device.use for device in cycles.devices):
        scene.cycles.device = 'GPU'
scene.cycles.samples = samples
scene.cycles.max_bounces = 12
scene.cycles.use_denoising = True
scene.cycles.sample_clamp_indirect = 6
scene.render.resolution_x = scene.render.resolution_y = size
scene.render.resolution_percentage = 100
scene.render.film_transparent = True
scene.world = bpy.data.worlds.new('Graphite')
scene.world.color = (.036, .037, .042)
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'

# Match the vertex shader's 42 closed lenses, including its rolled outer edges.
data = np.fromfile(root/'review/fins.bin',dtype='<f4').reshape(-1,6)
mesh = bpy.data.meshes.new('Fins')
faces = []
for i in range(42):
    for row in range(18):
        for j in range(96):
            start = (19*i + row)*96
            a, b = start+j, start+(j+1)%96
            faces.append((a+96, b+96, b, a))
mesh.from_pydata((data[:,:3]/200).tolist(),[],faces)
mesh.polygons.foreach_set('use_smooth', np.ones(len(faces),dtype=bool))
mesh.normals_split_custom_set_from_vertices(data[:,3:].tolist())
obj = bpy.data.objects.new('Sunlight', mesh)
scene.collection.objects.link(obj)
obj.matrix_world = Matrix.Rotation(.43,4,'Z') @ Matrix.Rotation(pitch,4,'X')
material = bpy.data.materials.new('Smoked champagne')
shader = material.node_tree.nodes.get('Principled BSDF')
shader.inputs['Base Color'].default_value = (.98,.665,.17,1.)
shader.inputs['Roughness'].default_value = .21
shader.inputs['Metallic'].default_value = metal
shader.inputs['Transmission Weight'].default_value = .93
shader.inputs['Coat Weight'].default_value = .29
shader.inputs['Coat Roughness'].default_value = .084
mesh.materials.append(material)

bpy.ops.object.camera_add(location=(0,0,25))
scene.camera = bpy.context.object
scene.camera.data.lens = 210
def strip(location, width, height, power, colour):
    bpy.ops.object.light_add(type='AREA',location=location)
    light = bpy.context.object
    light.rotation_euler = (-Vector(location)).to_track_quat('-Z','Y').to_euler()
    light.data.shape = 'RECTANGLE'
    light.data.size, light.data.size_y = width,height
    light.data.energy, light.data.color = power,colour

strip((-3,4,2.5), 5, 2.6, 285, (1,.98,.88))
strip((3,-1,-3), 1, 5, 295, (1,.86,.6))
strip((-3,3,-4), 1.6, 3, 68, (1,.94,.8))
strip((1,4,-1), 4, .6, 260, (1,.98,.9))
strip((-4,-2,-1), .5, 4, 210, (1,.68,.36))
strip((-1,-3,4), 3.8, .55, 120, (.92,.93,1))
strip((5,1,2), .4, 5, 180, (1,.88,.76))
scene.render.filepath = str(Path(tempfile.gettempdir()) / 'studio-night-torus.png')
bpy.ops.render.render(write_still=True)
