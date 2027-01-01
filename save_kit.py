"""Copy marked items from shots.js into kit.js (and their notes into continue_prompt.md).

In shots.js:
    // @kit name
    // @doc L.name(): one line on what it is and how to use it
    L.name = () => { ... };
    // @end
An item with a name that is already saved replaces the old one.
"""
import os, re, subprocess, sys, textwrap

shots = open('shots.js', encoding='utf-8').read()
found = re.findall(r'^[ \t]*// @kit +([\w-]+)[ \t]*\n(.*?)^[ \t]*// @end\b[^\n]*$', shots, re.M | re.S)
if len(found) != len(re.findall(r'^[ \t]*// @kit\b', shots, re.M)):
    sys.exit('shots.js: every "// @kit name" needs its own "// @end"')
if not found:
    print('No new kit items in shots.js')
    sys.exit(0)

old_kit = kit = open('kit.js', encoding='utf-8').read()
docs = []
for name, body in found:
    doc = re.search(r'^[ \t]*// @doc +(.+)$', body, re.M)
    if doc:
        docs.append((name, doc.group(1).strip()))
    code = textwrap.dedent(body).strip('\n')
    # braces keep each item's own variables from clashing with other items
    block = f'  // @kit {name}\n  {{\n{textwrap.indent(code, "    ")}\n  }}\n  // @end {name}\n'
    old = re.compile(rf'^  // @kit {re.escape(name)}\n.*?^  // @end {re.escape(name)}\n', re.M | re.S)
    if old.search(kit):
        kit = old.sub(lambda m: block, kit)
        print('Updated kit item:', name)
    else:
        at = kit.rindex('  return L;')
        kit = kit[:at] + block + '\n' + kit[at:]
        print('Saved new kit item:', name)

with open('kit.js', 'w', encoding='utf-8') as f:
    f.write(kit)
if subprocess.run(['node', '--check', 'kit.js']).returncode != 0:
    with open('kit.js', 'w', encoding='utf-8') as f:
        f.write(old_kit)
    sys.exit('A marked item has a code error, so kit.js was left unchanged')

if docs and os.path.exists('continue_prompt.md'):
    text = open('continue_prompt.md', encoding='utf-8').read()
    if '<!-- kit:end -->' not in text:
        text += '\n## Saved kit items\n<!-- kit:end -->\n'
    for name, doc in docs:
        line = f'- {doc} <!-- kit:{name} -->'
        old = re.compile(rf'^- .*<!-- kit:{re.escape(name)} -->$', re.M)
        if old.search(text):
            text = old.sub(lambda m: line, text)
        else:
            text = text.replace('<!-- kit:end -->', line + '\n<!-- kit:end -->')
    with open('continue_prompt.md', 'w', encoding='utf-8') as f:
        f.write(text)
