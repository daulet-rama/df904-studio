import { parts } from '../src/catalog.js'
import { separate } from '../src/separate.js'
let result = {}
for (const [id, spec] of Object.entries(parts)) {
  result[id] = Object.fromEntries(spec.nodes.map((name) => [name, [0, 0, 0]]))
  if (spec.split)
    result[id + 'Split'] = Object.fromEntries(
      spec.nodes.map((name) => [name, separate(id, name).toArray()]),
    )
}
console.log(JSON.stringify(result))
