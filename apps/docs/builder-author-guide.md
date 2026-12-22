# Build a nested form with the OurForm builder

This guide uses the M09c branch and public UI/API only. The builder runs in your application;
it does not send forms or answers to a service. The playground's custom Customer reference field
is a normal SDK registration, with no component-specific builder UI.

## Start from a clean checkout

```sh
git clone --branch m09c-logic-rules https://github.com/nawinisha231272-wm/formkit.git
cd formkit
npx --yes --package=node@22.22.3 --package=pnpm@10.10.0 pnpm install --frozen-lockfile
npx --yes --package=node@22.22.3 --package=pnpm@10.10.0 pnpm build
npx --yes --package=node@22.22.3 --package=pnpm@10.10.0 pnpm --filter @ourform/playground dev
```

Use the clone command as shown, without `--single-branch`: the deterministic count gate needs
`origin/main` as its comparison reference. If an existing clone lacks it, fetch the reference before
verification (this does not change your checked-out branch):

```sh
git fetch origin main:refs/remotes/origin/main
```

The root `.nvmrc` pins Node 22.22.3 and `packageManager` pins pnpm 10.10.0. The commands above provision
both explicitly; if you use nvm, `nvm install && nvm use` is equivalent for Node. Keep the pinned pnpm.
After building, this prints CLI usage and exits 0 with the pinned Node version:

```sh
npx --yes --package=node@22.22.3 --package=pnpm@10.10.0 node packages/cli/dist/cli.js --help
```

Open `http://127.0.0.1:4173/builder.html?empty`. The ready-made example is `?approved`; the screen-5
theme comparison is `/builder-themes.html`. The task below starts empty. Ports in use must be freed
or the app's Vite configuration adjusted consistently.

## The twelve-field task

1. Add **Tabs**, naming it **Customer onboarding** in the settings dialog. Save.
2. Add **Panel**, label **Contact**, inside its **First tab**. Save.
3. Add **Columns**, label **Contact details**, inside Contact. Save. Its two slots are Column 1/2.
4. Inside Column 1, add the following six fields, saving each dialog:

   | Palette type | Label         |
   | ------------ | ------------- |
   | Text         | Full name     |
   | Email        | Email         |
   | Text         | Phone         |
   | Text         | Customer type |
   | Text         | Company name  |
   | Text         | Tax ID        |

5. For **Company name**, open its **Conditional** tab. Under **Visible when**,
   choose **Add condition**, field **Customer type**, operator **equals**, value `business`. Save.
   A literal comparison string needs no JSON quotes. The generated expression references the other
   field's stable id; the display label/data key is not its expression id. The canvas shows hidden
   fields for authoring, with a condition chip; Preview executes the condition.
6. Choose **Column 2** in the outline and add these six fields there:

   | Palette type       | Label              |
   | ------------------ | ------------------ |
   | Customer reference | Customer reference |
   | Rating             | Experience         |
   | Select             | Industry           |
   | Checkbox           | Terms              |
   | Text               | Order reference    |
   | Textarea           | Notes              |

7. Open Customer reference's settings: its **Reference** tab and **Reference hint** editor come
   from the SDK field's metadata. Change the hint and check the live preview; Cancel discards it,
   or Save applies the edit once. No builder extension is required for this custom field.
8. Switch to **Preview**. Company name is absent until Customer type is `business`, then appears.
   Customer reference is a working text control. Switch to **JSON** to copy your form definition.
   There should be 12 value fields nested under Tabs › Panel › Columns, with six in each column.
   Save trial exports and screenshots outside the checkout (for example, a sibling evidence folder).
   Untracked JSON in the checkout is included in formatting checks. Capture evidence before stopping
   the dev server: restarting Vite can reload the page and clear this unsaved in-memory form.
9. Try Undo/Redo. Adding a component with its initial settings is one step. Copy/Paste, Duplicate
   and Wrap each commit once and never open settings. Cancel/Escape/Close discard a pending modal
   addition. Header Save emits `of-save` and shows Saving…; the host calls `markSaved()` or `markSaveFailed(message)`
   after storage completes. The demo simulates acknowledgement.

Phone is intentionally a plain Text field here; the advanced Phone component belongs to M10b.
A newly added Industry Select starts with editable **Option 1** and **Option 2**. Replace these
placeholders in Industry's **Display → Options** editor, for example with this JSON, then Save:

```json
[
  { "value": "software", "label": "Software" },
  { "value": "services", "label": "Services" }
]
```

Preview can then select either choice. Async providers belong to M10b and are not needed here.

### Mouse route

Drag a palette entry into a slot. The insertion line and tinted slot identify the destination while
dragging. Use the bottom of a column to append after its last field. Click a field to select it;
use its hover toolbar or right-click menu for actions. Only the active design tab is shown.
Selecting a hidden field through the outline reveals its tab. Search filters registered components.
An empty slot's +/placeholder opens a six-entry mini palette with search.

### Keyboard route

Tab to a palette button and Enter to add. The modal initially focuses Label; Ctrl/Cmd+A replaces it.
Ctrl/Cmd+Enter saves; Escape cancels. Tab/Shift+Tab navigates the modal; arrow keys switch its tab strip.
On macOS WebKit, browser keyboard access may require Option+Tab instead of Tab (and Shift+Option+Tab
backwards). The automated task exercises this native browser setting too.

The outline has one tab stop: Up/Down traverses rows, Left/Right collapses/expands or reaches
parent/children, Home/End goes to the first/last row. Enter on a component edits; Enter on a virtual
Column/Tab slot chooses it as the destination for the next palette add or paste. After choosing
Column 2, Shift+Tab back to the palette to add there. A newly selected value field adds subsequent
siblings immediately after it. Ctrl/Cmd+X then Ctrl/Cmd+V moves into the chosen slot; Alt+arrows
reorders/reparents. Space picks up, arrows move between destinations, Space drops, Escape cancels.
Shift+F10 opens the component menu. Live announcements describe pickup, destination and refusal.

Component shortcuts act on the selected component; check the outline highlight and selected-component
heading before using them. Enter on the intended outline row, then Escape from settings, is an explicit
way to select it without changing the form. Ctrl/Cmd+C copies, Ctrl/Cmd+V pastes, Ctrl/Cmd+D duplicates,
and Ctrl/Cmd+Shift+J opens component JSON. Inside the JSON editor or a text input, normal text clipboard
behavior applies. Copy itself creates no undo step; a subsequent Paste creates one.

Condition fields/operators use searchable pickers: type a label to filter, use arrows to navigate,
and Enter to select. Escape restores the current selection; Tab continues. Rows update the private
draft immediately. **Write as expression** is an optional synchronized view, with no separate Apply.
After switching to Preview, wait for its panel to appear before continuing Tab traversal. The workbench
scrolls within its panes: Tab to a lower field to bring it into view. A full-page screenshot may still
capture only the outer viewport; capture the relevant scrolled states separately.

## Register your own field in an application

```ts
import { createBuilder } from "@ourform/builder";
import { builtinComponents } from "@ourform/components";
import { bootstrap4Theme } from "@ourform/themes/bootstrap4";
import { bootstrap4BuilderTheme } from "@ourform/builder/themes/bootstrap4";
import {
  defineField,
  stringValue,
  stringProperty,
  controlAttributes,
  h,
} from "@ourform/sdk";

const reference = defineField({
  type: "acme.reference",
  title: "Customer reference",
  group: "Acme",
  value: stringValue(),
  properties: {
    hint: stringProperty({
      label: "Reference hint",
      default: "Customer reference",
      group: "Reference",
    }),
  },
  control: (p) =>
    h("input", {
      ...controlAttributes(p),
      value: p.value,
      placeholder: p.config.hint,
      class: p.theme.classFor("control"),
      oninput: (event: Event) =>
        p.setValue((event.target as HTMLInputElement).value),
      onblur: p.onBlur,
    }),
});
const builder = createBuilder(
  document.querySelector("#builder")!,
  {
    $formVersion: "1.0",
    id: "customer",
    display: "form",
    components: [],
  },
  {
    fields: [...builtinComponents, reference],
    themes: [bootstrap4Theme],
    builderThemes: [bootstrap4BuilderTheme],
    theme: "bootstrap4",
    chrome: { theme: "match-form", density: "comfortable" },
    onSchemaChange: ({ definition, patch }) => console.log(definition, patch),
  },
);
```

Use an empty, caller-owned mount; call `builder.destroy()` when it is removed. A builder title makes
registered components available in the palette. Headless slot declarations make SDK layouts drop
targets automatically. Register form themes from `@ourform/themes/<name>` and matching builder recipes from
`@ourform/builder/themes/<name>` explicitly on each instance. The playground registers all five;
applications pay for only the themes they register. Neutral chrome needs no additional recipe. Pin chrome independently
with `chrome.theme`, or supply custom `builderThemes` using `defineBuilderTheme`. See [the builder README](../../packages/builder/README.md)
for locks, filtered palettes, hidden editor groups/properties, icon overrides and host events.

At widths below 768px, the builder shows an accessible read-only form preview. Use a desktop viewport
for authoring. Bootstrap 4 remains fully supported for 1.0.

## Verify and report the author exercise

Stop the dev server, provision the matching browsers once, then run the full pinned verification:

```sh
npx --yes --package=node@22.22.3 --package=pnpm@10.10.0 pnpm exec playwright install chromium firefox webkit
npx --yes --package=node@22.22.3 --package=pnpm@10.10.0 pnpm verify
```

Linux screenshots use the official image
`mcr.microsoft.com/playwright:v1.56.1-noble@sha256:f1e7e01021efd65dd1a2c56064be399f3e4de00fd021ac561325f2bfbb2b837a`;
existing approved baselines are compared, never overwritten to make a run pass.

To compare the workbench screenshots inside that pinned image, run this from the checkout root:

```sh
sh scripts/linux-visuals.sh check workbench
```

For an independent guide trial, record the author/session provenance, branch/commit, start/first-render/
finish timestamps, commands/results, mouse and keyboard outcomes, exported definition and screenshots.
Use only this guide, the linked public builder README and the CLI's own help; do not inspect implementation
source or request implementation assistance. Record blockers/gaps when they occur. Timebox to 90 minutes;
stop and report a blocker after ten minutes without progress. AI evidence is not a human usability pass;
the latter remains required in M11. A trial does not approve implementation screenshots for the owner.

**More → Builder look** chooses Match form or Neutral and remembers the browser-user preference.
The form selector is **Theme**. Keyboard destination and wrap controls are inside More, not the main
inspector. Static Read-only/Disabled and Tooltip/Prefix/Suffix are generated Display properties;
Description is visible help, while Tooltip is a hover title.

## Author a Business customers root rule (M09c)

Start with `http://127.0.0.1:4173/builder.html?approved` at a desktop width. This has the
ready-made onboarding fields and a legacy Company-details visibility condition, but no root rules.
For a completed example and compiled graph use `?logic`; start the exercise from `?approved` so
you author the rule yourself. `?signals` is a smaller example. None of these pages stores form data
remotely. Save your exported JSON outside the checkout before refreshing the page.

1. Choose the header **Logic** tab, then **New rule**. Set **Rule name** to **Business customers**.
   Valid changes apply immediately, one builder command per edit; there is no separate Apply/Save
   for a rule. Header Save still asks your application to persist the whole definition.
2. In **When**, keep **A field changes**. Remove the initial **Full name** trigger, then use
   **Add trigger field** to choose **Customer type**. Pickers accept a typed filter, arrows and Enter;
   merely typing without selecting leaves the current choice unchanged. With no explicit trigger
   fields, the condition reads trigger the rule.
3. In **If**, choose **Add condition**. Choose **Customer type · equals · Business**. Radio/Select
   values use their configured options; Number comparisons use numeric inputs/operators. Add condition
   or Add group builds nested All/Any groups. The optional **Write as expression** view edits the same
   condition. **is one of** saves OR-of-equality expressions, never an executable string or literal list.
4. In **Then**, choose **Add action** three times and configure these rows. Each action has an
   **Action** picker and a **Component** picker. An intermediate incomplete row may show a diagnostic;
   finish its required selections to commit it. Nothing invalid enters schema or history.

   | Action    | Component       | Remaining settings                                            |
   | --------- | --------------- | ------------------------------------------------------------- |
   | Show      | Company details | None                                                          |
   | Require   | Tax ID          | None                                                          |
   | Set value | Order reference | Value source: Literal value; Value type: Text; Value: company |

   When changing an action kind, choose an eligible target if the previous one is no longer offered.
   Set property lists only trusted model capabilities. Values may be typed scalar literals, another
   field's value or a compact expression. Registered functions are trusted application code; form JSON
   cannot contain JavaScript. The function argument editor contains JSON expressions, not code.

5. Keep **Otherwise → Revert this rule's contributions**. Set values remain user-editable; revert
   clears a rule-set value only if the user has not subsequently edited it. State actions are derived
   continuously; calculations/submit assignments follow the authoritative browser/Node contract.
6. Use **Test this rule**. Enter `{"customerType":"business"}` in **Sample values (field ids to
   JSON values)** and choose **Run test**. These are stable component ids (inspect the canvas name tag
   or JSON view), not labels, keys or dotted data paths. The test runs only the selected rule plus legacy
   formulas in a disposable session. Expect Tax ID required and Order reference = company. Ordinary
   required-field errors from empty samples can also appear. The original form, preview values,
   selection and history remain unchanged; external services, other root rules, custom validators
   and effect callbacks are excluded. Pure functions and value adapters are trusted code, not a JS VM.
7. The **Dependency map** appears automatically after the editor is interactive. Reads → rule →
   action targets are compiler metadata. Disabled/unfinished rules remain inspectable. Expand
   **Compiled value edges** for exact data dependencies and **Legacy expression dependencies** for
   existing formulas/conditions. Clicking a rule opens it; clicking a field opens its Settings.
   Compile errors name cycles and invalid references; warnings show conflicting contributions.
8. Switch to **Preview**, select **Business** for Customer type and check Company details/Tax ID and
   Order reference. Change to Individual and confirm the state reverts. Try Undo/Redo in Logic, enable/
   disable, Duplicate rule, Move rule up/down and Delete rule. Action handles support pointer drag
   and Alt+Up/Down. Rule search and category filters do not change the saved definition.
9. Switch to **Build**. Customer type shows its Controls count; conditional components show an info
   chip. Open a field's Settings → Logic for related rules and **Add logic**. Save or cancel a dirty
   modal draft before navigating: the link refuses to discard it. Drawer edits are already live.

Invalid expressions remain local with an explanation. Undo/Redo or an external edit can invalidate a
local draft; reload it before overwriting a changed rule. Root logic is saved under `logic` and references
stable component ids. Builder setup registers the opt-in runtime automatically. Ordinary form hosts
and customer Node validation must explicitly register `createLogic()` from `@ourform/core/logic`;
otherwise a definition containing `logic` returns `missing-logic`.

### Self-hosted lazy assets and CSP

Logic UI and the dependency map are separate entries. Build loads neither; `preload: "idle"` imports
Logic/JSON but never the map. Opening Logic requests the map separately only after the editor mounts.
A failed request shows its reason and Retry without blocking editing. Leaving the mode or destroying
the builder cancels stale mounts; returning uses cached imports without mutating schema/history.

Deploy the entire emitted builder asset directory (including retry entries), and use `assetBase` for
its HTTP(S) directory. Use `styleNonce` with your app's CSP nonce; no eval/unsafe-eval or remote service
is needed by the SDK. React/Vite, vanilla, Angular CLI/AOT and script-tag examples cover strict CSP.
The Vite Angular development examples use Angular's JIT compiler; use the AOT Angular CLI example
for a strict-CSP deployment. Registered fonts/styles/assets must be available locally for offline use.
