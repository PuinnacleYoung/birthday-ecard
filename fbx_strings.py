import struct

with open(r'C:\Users\pandanyang\Desktop\All\xuan.fbx', 'rb') as f:
    data = f.read()

# Extract readable strings (likely mesh/material names)
strings = []
current = bytearray()
for b in data:
    if 32 <= b <= 126 or b in (9, 10, 13):
        current.append(b)
    else:
        if len(current) >= 3:
            s = current.decode('latin-1')
            if any(c.isalpha() for c in s) and not all(c in '0123456789abcdefABCDEF' for c in s):
                strings.append(s)
        current = bytearray()

# Deduplicate and filter
seen = set()
filtered = []
for s in strings:
    s = s.strip()
    if len(s) >= 2 and s not in seen and not s.startswith('http'):
        seen.add(s)
        filtered.append(s)

# Print likely mesh/material names
print("=== Likely object names ===")
for s in filtered[:100]:
    if any(key in s.lower() for key in ['mesh', 'obj', 'mat', 'hair', 'body', 'head', 'eye', 'cloth', 'belt', 'sword', 'xuan']):
        print(s)

print("\n=== All strings (first 100) ===")
for s in filtered[:100]:
    print(repr(s))
