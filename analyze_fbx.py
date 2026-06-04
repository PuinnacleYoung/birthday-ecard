import re

with open(r'C:\Users\pandanyang\Desktop\All\xuan.fbx', 'rb') as f:
    content = f.read()
    
    is_ascii = b'; FBX' in content[:50]
    print('ASCII format:', is_ascii)
    
    # Find Model nodes
    models = re.findall(br'Model:\s*\d+,\s*"([^"]+)"', content)
    print('\nModels found:', len(models))
    for m in models[:30]:
        try:
            name = m.decode('utf-8', errors='ignore')
            if not name.startswith('Model::'):
                print('  -', name)
        except:
            pass
    
    # Find materials
    mats = re.findall(br'Material:\s*\d+,\s*"([^"]+)"', content)
    print('\nMaterials found:', len(mats))
    for m in mats[:30]:
        try:
            name = m.decode('utf-8', errors='ignore')
            if not name.startswith('Material::'):
                print('  -', name)
        except:
            pass
    
    # Look for Geometry (mesh data)
    geoms = re.findall(br'Geometry:\s*\d+,\s*"([^"]+)"', content)
    print('\nGeometries found:', len(geoms))
    for g in geoms[:20]:
        try:
            name = g.decode('utf-8', errors='ignore')
            print('  -', name)
        except:
            pass
