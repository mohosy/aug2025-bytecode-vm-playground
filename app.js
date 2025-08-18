const programEl = document.getElementById("program");
const delayEl = document.getElementById("delay");
const delayVal = document.getElementById("delayVal");

const pcEl = document.getElementById("pc");
const stackEl = document.getElementById("stack");
const memoryEl = document.getElementById("memory");
const outputEl = document.getElementById("output");
const traceEl = document.getElementById("trace");

const vm = {
  instructions: [],
  labels: new Map(),
  pc: 0,
  stack: [],
  memory: {},
  output: [],
  running: false,
  timer: null
};

function trace(text) {
  traceEl.textContent = `${text}\n` + traceEl.textContent;
  traceEl.textContent = traceEl.textContent.slice(0, 7000);
}

function updateUI() {
  pcEl.textContent = String(vm.pc);
  stackEl.textContent = JSON.stringify(vm.stack);
  memoryEl.textContent = JSON.stringify(vm.memory);
  outputEl.textContent = vm.output.join(" ");
  delayVal.textContent = `${delayEl.value}ms`;
}

function parseProgram(source) {
  const instructions = [];
  const labels = new Map();

  const lines = source.split(/\r?\n/);
  for (let i = 0; i < lines.length; i += 1) {
    const raw = lines[i].replace(/;.*/, "").trim();
    if (!raw) continue;

    if (raw.endsWith(":")) {
      const label = raw.slice(0, -1).trim();
      labels.set(label, instructions.length);
      continue;
    }

    const [op, ...args] = raw.split(/\s+/);
    instructions.push({ op: op.toUpperCase(), args, line: i + 1, raw });
  }

  return { instructions, labels };
}

function resetVM() {
  try {
    const parsed = parseProgram(programEl.value);
    vm.instructions = parsed.instructions;
    vm.labels = parsed.labels;
    vm.pc = 0;
    vm.stack = [];
    vm.memory = {};
    vm.output = [];
    vm.running = false;

    if (vm.timer) {
      clearInterval(vm.timer);
      vm.timer = null;
    }

    traceEl.textContent = "";
    trace(`Loaded ${vm.instructions.length} instructions`);
    updateUI();
  } catch (err) {
    trace(`Parse error: ${err.message}`);
  }
}

function popValue() {
  if (!vm.stack.length) throw new Error("Stack underflow");
  return vm.stack.pop();
}

function stepVM() {
  if (vm.pc < 0 || vm.pc >= vm.instructions.length) {
    vm.running = false;
    if (vm.timer) {
      clearInterval(vm.timer);
      vm.timer = null;
    }
    trace("HALT (pc out of range)");
    return;
  }

  const ins = vm.instructions[vm.pc];
  trace(`pc=${vm.pc} ${ins.raw}`);

  const op = ins.op;
  const arg = ins.args[0];

  if (op === "PUSH") {
    vm.stack.push(Number(arg));
    vm.pc += 1;
  } else if (op === "LOAD") {
    vm.stack.push(Number(vm.memory[arg] ?? 0));
    vm.pc += 1;
  } else if (op === "STORE") {
    vm.memory[arg] = popValue();
    vm.pc += 1;
  } else if (op === "ADD") {
    const b = popValue();
    const a = popValue();
    vm.stack.push(a + b);
    vm.pc += 1;
  } else if (op === "SUB") {
    const b = popValue();
    const a = popValue();
    vm.stack.push(a - b);
    vm.pc += 1;
  } else if (op === "MUL") {
    const b = popValue();
    const a = popValue();
    vm.stack.push(a * b);
    vm.pc += 1;
  } else if (op === "DIV") {
    const b = popValue();
    const a = popValue();
    vm.stack.push(b === 0 ? Infinity : a / b);
    vm.pc += 1;
  } else if (op === "DUP") {
    const a = popValue();
    vm.stack.push(a, a);
    vm.pc += 1;
  } else if (op === "SWAP") {
    const b = popValue();
    const a = popValue();
    vm.stack.push(b, a);
    vm.pc += 1;
  } else if (op === "PRINT") {
    vm.output.push(String(popValue()));
    vm.pc += 1;
  } else if (op === "JMP") {
    if (!vm.labels.has(arg)) throw new Error(`Unknown label ${arg}`);
    vm.pc = vm.labels.get(arg);
  } else if (op === "JNZ") {
    const cond = popValue();
    if (cond !== 0) {
      if (!vm.labels.has(arg)) throw new Error(`Unknown label ${arg}`);
      vm.pc = vm.labels.get(arg);
    } else {
      vm.pc += 1;
    }
  } else if (op === "HALT") {
    vm.running = false;
    if (vm.timer) {
      clearInterval(vm.timer);
      vm.timer = null;
    }
    trace("HALT instruction");
  } else {
    throw new Error(`Unknown opcode ${op} at line ${ins.line}`);
  }

  updateUI();
}

function runVM() {
  if (vm.running) return;
  vm.running = true;
  vm.timer = setInterval(() => {
    try {
      if (!vm.running) return;
      stepVM();
    } catch (err) {
      trace(`Runtime error: ${err.message}`);
      vm.running = false;
      clearInterval(vm.timer);
      vm.timer = null;
    }
  }, Number(delayEl.value));
}

document.getElementById("sample").addEventListener("click", () => {
  programEl.value = `; Compute factorial(6)
PUSH 6
STORE n
PUSH 1
STORE acc
loop:
LOAD n
JNZ body
JMP end
body:
LOAD acc
LOAD n
MUL
STORE acc
LOAD n
PUSH 1
SUB
STORE n
JMP loop
end:
LOAD acc
PRINT
HALT`;
  resetVM();
});

document.getElementById("step").addEventListener("click", () => {
  try {
    stepVM();
  } catch (err) {
    trace(`Runtime error: ${err.message}`);
  }
});

document.getElementById("run").addEventListener("click", runVM);
document.getElementById("reset").addEventListener("click", resetVM);

delayEl.addEventListener("input", () => {
  delayVal.textContent = `${delayEl.value}ms`;
  if (vm.running) {
    clearInterval(vm.timer);
    vm.timer = null;
    runVM();
  }
});

document.getElementById("sample").click();
