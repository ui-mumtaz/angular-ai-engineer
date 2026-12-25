/** Lesson 22 runs. Usage: npm run l22 -- <hello | tools | call | outside | resource | delete | readonly | old | versions>  (no model, no key)   |   <cost | ask>  (real OpenAI calls). First: `npm ci --ignore-scripts` in lab/experiments/l22-mcp. */
import { copyFile, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import OpenAI from 'openai';
import { loadConfig } from '../src/config.js';
import { envelope, openWire, type Seen } from '../src/mcp/wire.js';

const at = (p: string) => fileURLToPath(new URL(`../../experiments/l22-mcp/${p}`, import.meta.url));
const SERVER = at('node_modules/@modelcontextprotocol/server-filesystem/dist/index.js'), FOLDER = at('folder');
/** My folder names are not interesting. A Windows path has more and more backslashes, the deeper it is inside of JSON. */
const ROOT = new RegExp(`(file:///)?${at('').split(/[\\/]+/).filter(Boolean).join('[\\\\/]+')}`, 'g');
const hide = (s: string) => s.replace(ROOT, '…').replace(/…[\\/]+(folder|outside)?([\\/]+(\.\.|[a-z-]+\.(md|txt)|outside))*/g, (path) => path.replace(/[\\/]+/g, '/'));
const show = (max = 1400) => ({ way, line }: Seen) => /^\s+at /.test(line) || console.log(`${{ out: '→', in: '←', noise: '?', log: '#' }[way]} ${hide(line).slice(0, max)}${hide(line).length > max ? ` … (${line.length} characters)` : ''}`);
const open = (o: { flags?: string[]; quiet?: boolean; max?: number } = {}) => openWire(process.execPath, [SERVER, ...(o.flags ?? []), FOLDER], { onLine: o.quiet ? undefined : show(o.max), timeoutMs: 60_000 });
const text = (r: any) => hide((r.content ?? []).map((c: any) => c.text).join('\n'));
type McpTool = { name: string; description: string; inputSchema: Record<string, unknown>; annotations?: Record<string, boolean> };
const live = () => { const c = loadConfig(); return { ai: new OpenAI({ apiKey: c.OPENAI_API_KEY!.reveal(), timeout: 30_000, maxRetries: 1 }), model: c.OPENAI_MODEL }; };
const forModel = (tools: McpTool[]) => tools.map((t) => ({ type: 'function' as const, name: t.name, description: t.description, parameters: t.inputSchema, strict: false }));

const runs: Record<string, () => Promise<void>> = {
  async hello() { const w = open(); await w.send('server/discover'); await w.close(); },
  async tools() {
    const w = open({ quiet: true }), { result } = await w.send('tools/list'); await w.close();
    for (const t of result.tools as McpTool[]) console.log(`${t.name.padEnd(26)} ${t.annotations?.readOnlyHint ? 'reads  ' : 'changes'} ${t.annotations?.destructiveHint ? 'can destroy' : ''}`);
    console.log(`${result.tools.length} tools, ${JSON.stringify(result.tools).length} characters`);
    console.log(JSON.stringify(result.tools.find((t: McpTool) => t.name === 'list_directory'), null, 1));
  },
  async call() { const w = open(); await w.send('tools/call', { name: 'list_directory', arguments: { path: FOLDER } }); await w.send('tools/call', { name: 'read_text_file', arguments: { path: `${FOLDER}/refunds.md` } }); await w.close(); },
  /** Three ways out of the folder, one wrong argument, one tool that doesn't exist. */
  async outside() {
    const w = open({ quiet: true });
    for (const [name, args] of [['read_text_file', { path: at('outside/salary-note.txt') }], ['read_text_file', { path: `${FOLDER}/../outside/salary-note.txt` }], ['list_directory', { path: at('') }], ['read_text_file', { file: 'refunds.md' }], ['read_minds', {}]] as const) {
      const { result, error } = await w.send('tools/call', { name, arguments: args });
      console.log(`${name} ${hide(JSON.stringify(args))}\n   ${error ? `protocol error ${error.code}: ${error.message}` : `isError=${result.isError ?? false}  ${text(result)}`}`);
    }
    await w.close();
  },
  async resource() {
    const w = open();
    await w.send('resources/list'); await w.send('resources/templates/list');
    await w.send('resources/read', { uri: new URL('../../experiments/l22-mcp/folder/refunds.md', import.meta.url).href });
    await w.send('prompts/list'); await w.close();
  },
  /** The server wants a person to agree. First we can't ask anybody, then we can. */
  async delete() {
    await copyFile(`${FOLDER}/support-hours.md`, `${FOLDER}/old-hours.md`);
    const w = open({ quiet: false }), ask = { name: 'delete_file', arguments: { path: `${FOLDER}/old-hours.md` } }, can = envelope({ elicitation: { form: {} } });
    const there = async () => console.log(`  files: ${(await readdir(FOLDER)).join(', ')}\n`);
    await w.send('tools/call', ask); await there();
    for (const action of ['decline', 'accept']) {
      const { result } = await w.send('tools/call', ask, can), [key] = Object.keys(result.inputRequests);
      await w.send('tools/call', { ...ask, inputResponses: { [key!]: action === 'accept' ? { action, content: { confirm: true } } : { action } }, requestState: result.requestState }, can);
      await there();
    }
    await w.close();
  },
  async readonly() {
    const w = open({ flags: ['--read-only'], quiet: true }), { result } = await w.send('tools/list');
    console.log(`with --read-only: ${result.tools.length} tools\n${result.tools.map((t: McpTool) => t.name).join(', ')}`);
    const r = await w.send('tools/call', { name: 'write_file', arguments: { path: `${FOLDER}/new.md`, content: 'x' } });
    console.log(`write_file → ${JSON.stringify(r.error ?? r.result)}`); await w.close();
  },
  /** The handshake of the revisions before 2026-07-28. Many programs still speak it. */
  async old() { const w = open({ max: 700 }); await w.send('initialize', { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'by-hand', version: '1.0.0' } }, null); await w.close(); },
  async versions() { const w = open({ max: 900 }); await w.send('tools/list', {}, envelope({}, '2099-01-01')); await w.close(); },
  /** What the list of tools costs before anybody has asked anything. */
  async cost() {
    const { ai, model } = live(), w = open({ quiet: true }), all = (await w.send('tools/list')).result.tools as McpTool[]; await w.close();
    const count = async (tools: McpTool[]) => (await ai.responses.inputTokens.count({ model, input: 'How long can I get a refund for a yearly plan?', tools: tools.length ? forModel(tools) : undefined })).input_tokens;
    for (const [name, tools] of [['no tools', []], ['reading tools', all.filter((t) => t.annotations?.readOnlyHint)], ['two tools', all.filter((t) => ['list_directory', 'read_text_file'].includes(t.name))], ['all tools', all]] as const) console.log(`${name.padEnd(14)} ${String(tools.length).padStart(2)} tools  ${await count(tools as McpTool[])} input tokens`);
  },
  /** The complete circle: server → our program → model → our program → server → model. At most 4 rounds. */
  async ask() {
    const { ai, model } = live(), w = open({ quiet: true }), all = (await w.send('tools/list')).result.tools as McpTool[];
    const tools = all.filter((t) => ['list_directory', 'read_text_file'].includes(t.name));
    const input: OpenAI.Responses.ResponseInputItem[] = [{ role: 'user', content: 'How long can I get a refund for a yearly plan? Look into the files.' }];
    let tokens = 0;
    for (let round = 1; round <= 4; round++) {
      const r = await ai.responses.create({ model, store: false, include: ['reasoning.encrypted_content'], max_output_tokens: 1500, instructions: `Answer in one sentence. Your files are in the folder ${FOLDER}`, tools: forModel(tools), input });
      tokens += r.usage?.total_tokens ?? 0;
      input.push(...(r.output as OpenAI.Responses.ResponseInputItem[]));
      const calls = r.output.filter((o) => o.type === 'function_call');
      if (!calls.length) { console.log(`round ${round}  the model answers: ${r.output_text}\ntokens   ${tokens} in all rounds`); break; }
      for (const c of calls) {
        console.log(`round ${round}  the model asks for ${c.name} ${hide(c.arguments)}`);
        if (!tools.some((t) => t.name === c.name)) throw new Error(`not offered: ${c.name}`);
        const { result, error } = await w.send('tools/call', { name: c.name, arguments: JSON.parse(c.arguments) });
        const output = error ? error.message : (result.content as { text: string }[]).map((x) => x.text).join('\n');
        console.log(`         the server answers ${JSON.stringify(hide(output)).slice(0, 160)}`);
        input.push({ type: 'function_call_output', call_id: c.call_id, output });
      }
    }
    await w.close();
  },
};
const run = runs[process.argv[2] ?? ''];
if (!run) console.log(`Choose one: ${Object.keys(runs).join(', ')}`); else await run();
