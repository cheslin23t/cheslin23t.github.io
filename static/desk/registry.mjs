// @command declarations from cheslin23t/JBCL-Commandline-CLI at e8ea1d9.
// Only metadata is used. No Python, client input or item lookup is executed.
const modules = {
  sys: [
    {
      name: 'quit',
      description: 'Quit the application',
      usage: 'quit',
      aliases: ['q', 'exit'],
      line: 3,
      handler: 'quit_command',
    },
    {
      name: 'help',
      description: 'Show help information',
      usage: 'help [command]',
      aliases: ['h', '?'],
      line: 17,
      handler: 'help_command',
    },
    {
      name: 'math',
      description: 'Evaluates a mathematical expression',
      usage: 'math <expression> (e.g. math 5 + 5 or math sqrt(144))',
      aliases: ['calc', 'm', 'eval'],
      line: 49,
      handler: 'math_command',
    },
  ],
  values: [
    {
      name: 'value',
      description: 'Shows the value of item(s)',
      usage: 'value <name...>',
      aliases: ['v', 'val', 'item', 'it', 'itm'],
      line: 3,
      handler: 'values',
    },
    {
      name: 'dupe',
      description: 'Reveals whether an item is a dupe',
      usage: 'dupe <username...>',
      aliases: ['du', 'd'],
      line: 54,
      handler: 'item',
    },
    {
      name: 'inventory',
      description: 'Shows the inventory of a user [Placeholder]',
      usage: 'inventory <user>',
      aliases: ['inv', 'in'],
      line: 117,
      handler: 'inv',
    },
    {
      name: 'trade',
      description: 'Evaluates a trade between you and another user',
      usage: 'trade',
      aliases: ['tr', 'calculate', 'calc', 'c', 't'],
      line: 121,
      handler: 'trade',
    },
  ],
};

// Match util/registry.py: each name and its aliases point to the same record.
// Keep the assignments in order so a repeated key can be inspected.
export function register(reverse = false) {
  const bindings = new Map();
  for (const file of reverse ? ['values', 'sys'] : ['sys', 'values']) {
    for (const declaration of modules[file]) {
      const record = { ...declaration, file };
      for (const key of [record.name, ...record.aliases]) {
        if (!bindings.has(key)) bindings.set(key, []);
        bindings.get(key).push(record);
      }
    }
  }
  return bindings;
}

export function helpFor(input, registry) {
  const words = input.trim().split(/\s+/);
  const first = words[0].toLowerCase();
  const help = registry.get(first)?.at(-1)?.name === 'help';
  const key = (help ? (words[1] ?? '') : first).toLowerCase();
  if (help && !key) {
    // The Python help command lists each canonical name once.
    const all = new Set([...registry.values()].map(records => records.at(-1)));
    return {
      title: 'Available commands',
      key,
      text: [...all].map(record => record.name.padEnd(11) + record.aliases.join(', ')).join('\n'),
      note: 'Each command appears once, alongside its aliases.',
    };
  }
  const matches = registry.get(key) ?? [];
  const record = matches.at(-1);
  if (!record)
    return {
      title: 'No such command',
      key,
      text: 'Type help to list the registered names.',
      note: 'No module registered this key.',
    };
  const text = [
    "Help for command '" + record.name + "':",
    'Description: ' + record.description,
    'Usage: ' + record.usage,
    'Aliases: ' + record.aliases.join(', '),
  ].join('\n');
  const note =
    matches.length > 1
      ? matches.map(item => item.file + '.py registers ' + item.name).join(' first. ') +
        ' last, replacing the earlier entry for ' +
        key +
        '.'
      : key === record.name
        ? 'The command name points directly to ' + record.handler + '() in ' + record.file + '.py.'
        : key + ' and ' + record.name + ' point to the same function, ' + record.handler + '().';
  return {
    title: key === record.name ? record.file + '.py → ' + record.handler + '()' : key + ' → ' + record.name,
    text,
    note,
    key,
    record,
  };
}
