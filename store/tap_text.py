import sys, re, subprocess
x = open(sys.argv[1], encoding='utf8', errors='ignore').read()
for t in sys.argv[2:]:
    m = re.search(r'text="%s"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"' % re.escape(t), x)
    if m:
        a, b, c, d = map(int, m.groups()); subprocess.run(['adb', 'shell', 'input', 'tap', str((a + c) // 2), str((b + d) // 2)]); print('tap', t); sys.exit(0)
sys.exit(1)
