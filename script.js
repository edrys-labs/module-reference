// module-reference: page logic. Loaded in <head> without `defer`, so the
// Alpine component below is registered before the deferred Alpine script starts.

window.prettyPrintJSON = function (obj, indent = 2) {
  // First, stringify the object normally to handle all JSON syntax
  let jsonString = JSON.stringify(obj, null, indent)

  // Then show escaped newlines in strings as real line breaks. Escaped
  // backslashes are matched too and kept, so a literal "\n" (`\\n` in
  // JSON) stays as it is.
  return jsonString.replace(/\\\\|\\n/g, (escape) =>
    escape === '\\n' ? '\n' + ' '.repeat(indent + 2) : escape
  )
}

const TAB_KEY = 'module-reference.tab'

// all page state; registered before the deferred Alpine script starts
document.addEventListener('alpine:init', () => {
  Alpine.data('reference', () => ({
    edrys: undefined,

    tabs: [{ id: 'data' }, { id: 'messages' }, { id: 'state' }],
    tab: 'data',

    send: { subject: '', body: '', recipient: 'all' },

    messages: [],
    seq: 0,
    max: 200,
    promiscuous: true,
    unsubscribe: null,

    result: null,

    // set from Edrys.onLanguage, so the template redraws its texts
    language: (window.Edrys?.language || 'en').split('-')[0],

    init() {
      try {
        const saved = localStorage.getItem(TAB_KEY)
        if (this.tabs.some((t) => t.id === saved)) this.tab = saved
      } catch (e) {}

      Edrys.onUpdate((e) => {
        this.edrys = { ...e }
      })
      this.listen()
      Edrys.onLanguage?.((language) => {
        this.language = (language || 'en').split('-')[0]
      })

      this.$watch('promiscuous', () => this.listen())
      this.$watch('tab', (tab) => {
        try {
          localStorage.setItem(TAB_KEY, tab)
        } catch (e) {}
        // CodeMirror measures itself wrong while its tab is hidden
        if (tab === 'state') this.$nextTick(() => editor?.refresh())
      })
    },

    t(key, vars = {}) {
      return translate(this.language, key, vars)
    },

    // displayName is the short ID; username is a chosen name, or null, and isn't unique
    userLabel(user) {
      return [user?.username, user?.displayName].filter(Boolean).join(' · ')
    },

    // re-registered when promiscuous changes, with onMessage's unsubscribe
    listen() {
      if (this.unsubscribe) this.unsubscribe()
      this.unsubscribe = Edrys.onMessage((m) => {
        // usernames are long keys; keep the display name the sender had
        const sender = Edrys.liveClass?.users?.[m.from]
        this.messages.unshift({
          ...m,
          id: ++this.seq,
          fromName: this.userLabel(sender) || m.from,
        })
        if (this.messages.length > this.max) this.messages.pop()
      }, this.promiscuous)
    },

    sendMessage() {
      const { subject, body, recipient } = this.send
      Edrys.sendMessage(
        subject,
        body,
        recipient === 'all' ? undefined : recipient
      )
    },

    // tab bar: arrow keys move between tabs, as in the ARIA tabs pattern
    move(step) {
      const i = this.tabs.findIndex((t) => t.id === this.tab)
      const n = this.tabs.length
      this.tab = this.tabs[(i + step + n) % n].id
      this.$nextTick(() => document.getElementById('tab-' + this.tab).focus())
    },

    count(tab) {
      return tab === 'messages' ? this.messages.length || '' : ''
    },

    users() {
      return Object.values(this.edrys.liveClass.users)
    },

    // the state of the room this peer is in, and of all other rooms
    roomState() {
      return this.edrys.liveClass.rooms[this.edrys.liveUser?.room] || {}
    },
    otherRooms() {
      return Object.entries(this.edrys.liveClass.rooms).filter(
        ([name]) => name !== this.edrys.liveUser?.room
      )
    },

    otherUsers() {
      return this.users().filter((u) => u.name !== this.edrys.username)
    },

    // known roles in the user's language, others as they are
    roleLabel(role) {
      if (!role) return ''
      return TEXTS.en['role_' + role] ? this.t('role_' + role) : role[0].toUpperCase() + role.slice(1)
    },

    // a config value as Edrys hands it over: parsed JSON, a string, or empty
    isEmpty(value) {
      return value === undefined || value === null || value === ''
    },
    isBlock(value) {
      return !!value && typeof value === 'object'
    },
    show(value) {
      return this.isEmpty(value) ? this.t('none') : prettyPrintJSON(value)
    },

    body(value) {
      return typeof value === 'string' ? value : prettyPrintJSON(value)
    },
    preview(value) {
      return typeof value === 'string' ? value : JSON.stringify(value)
    },
    time(date) {
      return new Date(date).toLocaleTimeString()
    },
  }))
})

// The example editor: a local CodeMirror instance, not synced to peers
let editor

window.initEditor = () => {
  editor = CodeMirror(document.getElementById('editor'), {
    mode: 'javascript',
    // colours in style.css (.cm-s-edrys), from the classroom's theme
    theme: 'edrys',
    lineNumbers: true,
    autoCloseBrackets: true,
    matchBrackets: true,
    tabSize: 2,
    value: `// All modules in a room share one state Map,
// so prefix keys with your module's name.

// Add a map and insert two values
let state = Edrys.getState('reference.demo', 'Map')

// This performs one transaction, otherwise
// the onUpdate event would be triggered on every change
Edrys.updateState(() => {
    state.set('option', 12)
    state.set('option2', 13)
})

// create a sharable awareness state
let awareness = Edrys.getState('reference.demo', 'Awareness')

// read a value, this returns undefined if it
// has not been set before, or the value itself
console.log('Get Value =>', Edrys.getState('reference.counter', 'Value'))

// update or initialize the value directly by passing a new value
Edrys.getState('reference.counter', 'Value', 12)

// clear the value
// Edrys.clearState('reference.counter')

// Edrys.getState() returns the entire Map of the room,
// shown under "Room state" below

// the value of the last line is shown below the editor
Edrys.getState('reference.counter', 'Value')`,
  })
}

// Runs the editor content; returns what to show below the editor
function evalCode() {
  let result
  try {
    result = eval(editor.getValue())
  } catch (e) {
    return { failed: true, text: `${e.name}: ${e.message}` }
  }
  // the template shows t('done'), in the current language
  if (result === undefined) return { failed: false, done: true }
  try {
    return { failed: false, text: prettyPrintJSON(result) }
  } catch (e) {
    // not serialisable, e.g. a Yjs type with circular references
    return { failed: false, text: String(result) }
  }
}
