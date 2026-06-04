import pyassimp
import sys

scene = pyassimp.load(r'C:\Users\pandanyang\Desktop\All\xuan.fbx')

print(f"Meshes: {len(scene.meshes)}")
print(f"Materials: {len(scene.materials)}")
print()

for i, mesh in enumerate(scene.meshes):
    print(f"Mesh {i}: '{mesh.name}'")
    print(f"  Vertices: {len(mesh.vertices)}")
    print(f"  Faces: {len(mesh.faces)}")
    print(f"  Material index: {mesh.materialindex}")
    print(f"  Has colors: {mesh.colors != []}")
    print(f"  Has UVs: {mesh.texturecoords != []}")
    print()

if scene.materials:
    print("Materials:")
    for i, mat in enumerate(scene.materials):
        print(f"  Material {i}: {mat}")

# Print scene graph
print("\nScene hierarchy:")
def dump(node, indent=0):
    print("  " * indent + f"{node.name} ({node.type})")
    for child in node.children:
        dump(child, indent + 1)
dump(scene.rootnode)

pyassimp.release(scene)
