# Edrys Reference Module

A module for developers of Edrys modules. Add it to any class to see what the
[Edrys module API](https://github.com/edrys-labs/edrys-Lite/tree/main/src/api) hands a module,
to send and inspect messages, and to try out the shared state API live. It is
a single `index.html` (Alpine.js, water.css, CodeMirror), so it is also a small
example to start a new module from.

![Screenshot](screenshot.png)

## Usage

Add this URL to your class (Settings → Modules):

```
https://edrys-labs.github.io/module-reference/
```

It is shown everywhere (`show-in: *`): lobby, rooms and stations, for every
role.

## What it shows

**Room Data**: what `Edrys.onUpdate` delivers to the module: `Edrys.username`,
the live user's display name and room, `Edrys.role`, and from `Edrys.module`
the URL, `config`, the config of the current role (`studentConfig`,
`teacherConfig` or `stationConfig`) and where the module is shown.

**Room Messaging**

- *Send Messages*: sends `Edrys.sendMessage(subject, body)` to everyone in the
  room, or to one user (`Edrys.sendMessage(subject, body, username)`).
- *Received Messages*: lists the messages that arrive in the room with sender,
  subject, body (objects are shown as JSON), sending module and time. By
  default it listens with `Edrys.onMessage(handler, true)` (promiscuous), so it
  shows messages from **all** modules in the room, which helps to debug how
  modules talk to each other (e.g. an editor sending `execute` to a terminal).
  Untick the checkbox to see only messages from this module's URL, which is
  `onMessage`'s default. The newest 200 messages are kept.

**Other Class Data**

- *Editor*: a local (not synced) playground with an example of the state API:
  `getState` with `Map`, `Value` and `Awareness`, `updateState` transactions
  and `clearState`. **Eval** runs it and shows the value of the last line, or
  the error, below the editor.
- *Live Rooms*: the state of every room, as JSON.
- *Live Users*: everyone in the class, with role, room, join date, raised hand
  and number of connections.

Keep in mind that the room state is **one** Yjs Map per room, shared by all
modules in that room. Prefix your keys with your module's name; the example
uses `reference.demo` and `reference.counter`.

## Configuration

Everything you enter in the module's settings is displayed under *Room Data*,
so you can see how Edrys passes it on (JSON is parsed, anything else stays a
string). The module declares a small `module-config` as an example of the
settings form, one field per config with a different field type each. The
fields have no effect besides being displayed:

| Config          | Field     | Type        | Meaning                                           |
| --------------- | --------- | ----------- | ------------------------------------------------- |
| `config`        | `note`    | `text-area` | Any text, shown to every role                     |
| `studentConfig` | `level`   | `select`    | `beginner` or `advanced`, shown to students       |
| `teacherConfig` | `verbose` | `boolean`   | Example flag, shown to teachers                   |
| `stationConfig` | `bench`   | `number`    | Example number (e.g. the lab bench), shown to stations |

```json
{ "note": "Hello class" }
```

A `select` lists its choices in `options`:

```html
<meta
  name="module-config"
  content="{
    'studentConfig': {
      'level': {
        'type': 'select',
        'options': ['beginner', 'advanced'],
        'hint': 'Example choice, shown to students under Student Config'
      }
    }
  }"
/>
```

Note that every role's iframe receives all configs, including
`teacherConfig`: don't put secrets there.

The module sends no messages and writes no state on its own, only when you
press *Send message* or *Eval*.

## License

[MIT](LICENSE) © edrys-labs
