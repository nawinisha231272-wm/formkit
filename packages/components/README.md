# @ourform/components

Text, Number, Checkbox and Rating, authored entirely on the public SDK with no external runtime dependencies.
Exports: textField, numberField, checkboxField and ratingField. Register each .model on an engine and
put .views in the renderer's per-form view map.

Text is a string input, Number is number|null (zero is valid), Checkbox is boolean and Rating is number|null.
Number accepts optional `validation.step` (> 0) and `validation.decimals` (integer 0–15). Values off
the step grid or with too many decimal places fail the same registered Number model validator in
browser and Node validation; values are never rounded. A configured minimum anchors the grid, otherwise
the grid is anchored at zero. Generated builder Settings use numeric inputs for Number defaults, step
and decimal-place rules.
An unset Rating is null and fails required validation. Rating's properties are typed `{ max: number,
allowHalf: boolean }`, defaulting to 5 and false. max is constrained to 1–10; half-star mode adds half-step
buttons. Metadata generates the same property editors used by the playground; no Rating editor is handwritten.

Controls spread shared a11y/state attributes, report blur/value changes and expose focus refs. They render
with h() and update in place through the keyed renderer. Full shell semantics and themes arrive in M03.
See ADR-0002 for the measured renderer choice and the 29-meaningful-line Rating definition.

Use the playground's “Try all four SDK controls” link (`/?sdk`) for Number/Checkbox along with feedback.
`/sdk-probe.html` is a development-only automated test page for lifecycle and framework embedding.

## M06 Tier 1

builtinFields is the frozen shared registration list used by every adapter: Text, Textarea, Number,
Email, Password, Checkbox, Radio, Select, Hidden, Content, Button, plus the existing Rating.
New named exports: textareaField, emailField, passwordField, hiddenField, radioField, selectField,
contentField, buttonField and sanitizeContent. Static choices have options metadata with unique nonempty
string values. Email/options domain rules run in the headless validator registry. Radio uses a group shell.
Hidden remains submitted/validated data; conditional invisibility is a separate concept.

Content/Button are non-value defineDisplay controls. Button properties action/text/event select submit,
reset or a host custom action. Content's html property is converted to an allow-listed VNode subset
(p/strong/em/b/i/ul/ol/li/br/a/code/pre/span), never written as raw HTML. Only safe anchor href/title are
retained, with explicit http/https/mailto/tel protocols. Active embedded subtrees/events/styles/media are
dropped. Source/nesting limits are 100,000 characters/64 levels. sanitizeContent returns a safe VNode,
not a sanitized HTML string for arbitrary HTML sinks. See ADR-0008 for details and limits.

M07 exports panelLayout, columnsLayout, fieldsetLayout and containerLayout. builtinLayouts contains
these four descriptors; builtinComponents combines them with the compatible builtinFields list.
Panel/Fieldset/Columns are data-transparent; Container nests values under its key. Example definition:

```json
{
  "id": "details",
  "type": "panel",
  "label": "Details",
  "components": [
    {
      "id": "columns",
      "type": "columns",
      "components": [
        {
          "id": "name",
          "type": "text",
          "key": "name",
          "label": "Name",
          "layout": { "width": 6 }
        }
      ]
    }
  ]
}
```

Run `pnpm dev` and open `/onboarding.html` for the 40-field fixture. All five themes share responsive
12-column sizing (width 1–12, default 12), stacking at viewport widths up to 640px.

M09 adds `tabsLayout` (type `tabs`) to builtinLayouts/builtinComponents. Its `tabs` options property
uses stable values as slot names and literal editable labels as captions; default first/second slots
accept fields/layouts/composites. Tabs is presentation-only: keyed descendants retain ordinary scopes.
Runtime follows APG horizontal tabs (Left/Right wrap, Home/End, automatic activation); inactive panels
remain mounted. Error focus reveals ancestor tabs; theme/tab changes preserve controls/session state.
Design mode exposes all slots; removing/renaming an occupied slot is invalid. Fixture: fixtures/forms/nested-tabs/customer.json.

M09a (ADR-0015): Columns uses `columns: [{width,components}]` (integer widths 1..12 totaling 12), with
positional column_0/column_1 slots and no redundant child.slot. Legacy flat Columns/layout.width inputs
migrate without mutation; multi-row spans retain order through nested transparent rows. Ordinary layout
components/slot semantics and submission scopes remain. Builder palette eligibility requires an explicit
nonblank builder title. The current UI is a harness; spec 10/M09b replaces its interactions.

M09c's unshipped property prototype marks explicit safe display/constraint capabilities on built-in
models. Select/Radio options, Rating max/half steps, Button text and sanitized Content HTML also
have explicit config grants. Rating distinguishes `properties.max` (stars) from `validation.max`
(response constraint); ambiguous short aliases are refused. Tabs' structural options remain unmarked.
The existing schema/controls stay unchanged until rules derive an overlay. Runtime size approval and
full property-delivery checks are pending; see docs/reviews/m09c-property-budget-question.md.
