import { registerHooks } from "node:module"

registerHooks({
  resolve(name, context, next) {
    if (name === "@radar/config")
      return next(new URL("../packages/config/index.ts", import.meta.url).href, context)
    if (name.startsWith(".") && context.parentURL?.endsWith(".ts") && !name.endsWith(".ts"))
      return next(name + ".ts", context)
    return next(name, context)
  },
})
