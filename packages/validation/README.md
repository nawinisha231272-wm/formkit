# @ourform/validation

Browser/customer Node validation with no DOM, renderer or external runtime dependency.

```ts
import {
  compileForm,
  validateSubmission,
  toSubmissionSchema,
} from "@ourform/validation";
const result = compileForm(engine, definition); // engine already has models/validators
if (result.ok) {
  const validation = await validateSubmission(result.form, submittedData, {
    providers,
    unknownKeys: "reject", // default; opt into "strip" for unknown scope keys
  });
  const schema = toSubmissionSchema(result.form);
}
```

compileForm accepts unknown definitions and returns the engine's CompileResult diagnostics.
validateSubmission returns ValidationResult (valid/errors with path, componentId and FieldError). Supply
server-side providers explicitly; the compiled form retains validator functions, not engine provider
instances. Register equivalent host functions/validators in browser and Node. This API sends nothing.

The boundary rejects unsafe/non-object JSON, malformed scopes, normalization/serialization
coercions, missing visible required fields and forged calculations. Custom serialized data must round-trip
through normalize/serialize. It validates with the same session pipeline, including async rules, then disposes
its temporary session. Provider exceptions fail validation. Providers are trusted host code and own timeouts.

JSON Schema output is Draft 2020-12. Static type/rule/required/option constraints are assertions; conditional
visibility/validation, calculations and custom validators are x-ourform-\* annotations. Use the SDK for those
runtime rules; bare JSON Schema validation does not execute them. Arbitrary adapter domain rules need model
validators and correct jsonSchema hints. No Ajv/runtime code generation dependency is shipped.

See ADR-0008 and the shared good/bad fixtures. Build: pnpm --filter @ourform/validation build.

## Unknown keys

`ValidateSubmissionOptions` accepts `unknownKeys: 'reject' | 'strip'` (default `'reject'`). Reject reports
unknown keys at the root or declared object scopes. Strip copies only known keys before creating the
validation session, so calculations and host validators see the filtered snapshot. Caller input is never
mutated. Adapter-owned object/array values retain their internal keys and must still round-trip canonically.

Both modes reject unsafe JSON (including prototype keys, even inside ignored properties), malformed known
scopes, coercions, missing required values and forged calculations. Invalid option strings throw TypeError.
The result stays ValidationResult; it does not return a cleaned payload or mutate what a host persists.
Generated JSON Schema remains strict (`additionalProperties: false`); bare Ajv does not implement this
SDK preprocessing. See ADR-0011 and the shared browser/Node policy tests.

Playground: open `/tier1.html`, choose Unknown key policy, and validate the sample with extra keys.
The demo shows default rejection, opt-in stripping and the unchanged original extra property.

M09c root-rule prototype: compile with an engine explicitly configured with `createLogic()` from
`@ourform/core/logic`. Validation reuses its compiled runtime through its compiled `replay()` capability. It derives load-rule
state from submitted data but never replays load setValue/clear initializers. It applies submit rules,
enforces derived state and rejects forged non-overridable calculated/submit assignments. Load/change/
event assignments and allowOverride:true values remain editable, not forgery. A setValue/clear rule
writing a non-overridable calculated target fails compilation with logic-calculation-conflict. No automatic logic runtime import occurs here.
Full effect/call lifecycle support is not complete in this unshipped prototype.

Root-rule JSON Schema output carries `x-ourform-logic`; dynamic required/visibility/constraint and
server-filled fields are annotations, not unconditional JSON Schema requirements. Static fields and
canonical type hints remain. JSON Schema alone does not run these rules or reject all forged values;
`validateSubmission` with the same registered engine remains authoritative.

Combined calculations use the field formula at position zero, with active root formulas folded in
rule order. If no root formula is active, the field formula returns. Its allowOverride governs the
combined result: allowed user overrides are accepted and validated in Node; protected results reject
forgery. With no own formula, existing otherwise/revert clearing and later user edits are preserved.

`validateSubmission` uses the same resolved custom validation messages as a browser session. A
configured translation key is used when the host resolves it; otherwise an author literal wins,
then the host's library-default translation and English default. See spec 01 for message fields,
recognized codes and the 512-code-point limit.
