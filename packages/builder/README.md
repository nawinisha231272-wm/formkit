# @ourform/builder

Reusable, customer-owned visual builder. It adds DOM UI to headless `@ourform/builder-core` and the
real form renderer; no framework, drag library, global registry or network dependency is introduced.

```ts
import { createBuilderController } from "@ourform/builder";
import { builtinComponents } from "@ourform/components";
import { AddComponent } from "@ourform/builder-core";
import { baseTheme } from "@ourform/themes/base";
import { bootstrap4Theme } from "@ourform/themes/bootstrap4";
import { bootstrap4BuilderTheme } from "@ourform/builder/themes/bootstrap4";
const controller = createBuilderController(
  document.querySelector("#builder")!,
  {
    schema: {
      $formVersion: "1.0",
      id: "draft",
      display: "form",
      components: [],
    },
    fields: builtinComponents,
    theme: "base",
    themes: [baseTheme, bootstrap4Theme],
    builderThemes: [bootstrap4BuilderTheme],
    historyLimit: 100,
    onSchemaChange: ({ definition, patch }) => saveLocally(definition, patch),
  },
);
controller.builder.dispatch(new AddComponent("tabs"));
controller.selectSlot({
  parentId: controller.builder.getState().selection!,
  slot: "second",
});
controller.setTheme("bootstrap4");
controller.setMode("dark");
const diagnostics = controller.load(importedJson);
controller.destroy();
```

The mount must be empty and caller-owned. The lower-level function requires field bindings (models plus views); an optional engine supplies
customer headless registrations/providers. `renderBuilder` from `@ourform/element` registers built-ins
for convenience. HostOptions
carry customer providers, native bridges, data, translation and themes. `BuilderController` exposes
engine, immutable headless builder, current preview, load/selectSlot/setTheme/setMode/setChrome,
markSaved/markSaveFailed and destroy.
`onPreviewReady` receives each replacement preview and undefined during cleanup. Repeated destroy
is safe; later mutations throw. Detached UI buttons/listeners cannot edit the draft.

Palette and all property editors are generated from registrations. Tabs expose generated caption,
order, add and remove controls in Settings; occupied tab slots cannot be removed. Columns expose
generated count and width controls; populated columns cannot be removed and widths total 12. Both
editors retain the existing form definition shapes. An SDK layout with declared
slots automatically gets nested drop indicators. Drag palette entries or selection handles into any
slot. The outline follows tree keyboard navigation: Up/Down, Left/Right collapse/parent/child,
Home/End and typeahead. Enter/F2 edits properties; Delete removes. Ctrl/Cmd+X then Ctrl/Cmd+V cuts
into the selected insertion point; Escape cancels. Alt+Up/Down reorders, Alt+Left moves after the parent,
Alt+Right moves into the preceding sibling's first slot. Toolbar controls provide equivalent actions.
These shortcuts do not capture response inputs. Refused drops show a live accessible reason.

Expression properties provide condition rows (AND; equality/order/empty) plus full compact-expression
JSON. Literal comparison strings work without quotes; JSON literals preserve numbers/booleans/null.
Definition JSON imports atomically, retaining the draft/history on errors. Remove may leave a
repairable dangling-reference draft; preview resumes after repair/undo. The patch region exposes the
last RFC 6902 patch. `of-schema-change` bubbles and crosses shadow boundaries with frozen
`{definition,patch}` detail; selection/no-ops, response data and theme changes emit no schema patch.

Design mode exposes hidden fields and the active tab slot, makes portable controls inert and displays
native placeholders; the preview executes real controls. Both views share one session (processors and
providers run once). Structural/schema changes recreate the session; matching value-field IDs retain
answers, while transient state and removed answers are not history. Appearance changes retain field,
handle and insertion-button identity, focus/caret, values and state. Chrome stays independent of form
appearance. Tabs and all five themes are supported, including Bootstrap 4 for 1.0.

Wrappers: `<our-form-builder>` / `defineOurFormBuilderElement` and `renderBuilder` in `@ourform/element`,
React `FormBuilder`, Angular `OurFormBuilderComponent`. See their READMEs for ownership/lifecycle rules.
Demo: `/builder.html` (or `?empty`, `?fixture`, `?approved`), plus `/builder-themes.html` in the playground; each example app has `/builder.html`.

Verification: `tests/e2e/nested-builder.spec.ts`, `builder-hosts.spec.ts`, and headless
`packages/builder-core/tests/nested.test.ts`. See ADR-0014 and spec 07.

Linux visuals: `sh scripts/linux-visuals.sh record m09` only when the selected suites have no Linux
PNGs; `sh scripts/linux-visuals.sh check m09` thereafter. Both use the digest-pinned official Playwright
image in scripts/playwright-container.json. Runtime Tabs captures both panels in three browsers and
five themes; builder preview images cover all six hosts and five themes in Chromium. Functional and
axe host conformance runs in all three browsers. Mac/Linux baselines are always separate.

## Browser factory

`createBuilder(element, definition, options)` is the browser convenience form of
`createBuilderController(element, {...options, schema: definition})`. Pass your engine/registered
fields explicitly; framework wrappers include the built-ins for you. For example:

```ts
import { createBuilder } from "@ourform/builder";
import { builtinComponents } from "@ourform/components";
import { bootstrap5Theme } from "@ourform/themes/bootstrap5";
import { bootstrap5BuilderTheme } from "@ourform/builder/themes/bootstrap5";
const builder = createBuilder(document.querySelector("#builder")!, definition, {
  fields: [...builtinComponents, customerReference],
  themes: [bootstrap5Theme],
  builderThemes: [bootstrap5BuilderTheme],
  theme: "bootstrap5",
  chrome: { theme: "match-form", density: "comfortable" },
});
```

`@ourform/builder` ships Neutral chrome and imports no form theme. Register only the form themes and
matching builder recipes the instance needs. The picker lists only registered eager/lazy themes. A
custom recipe from `defineBuilderTheme` uses the same `builderThemes` registry. Material extends Base,
so its convenience entry supplies both form descriptors:

```ts
import { materialThemes } from "@ourform/themes/material";
import { materialBuilderTheme } from "@ourform/builder/themes/material";

const builder = createBuilder(root, definition, {
  themes: materialThemes,
  builderThemes: [materialBuilderTheme],
  theme: "material",
  lazyThemes: [
    {
      name: "bootstrap5",
      label: "Bootstrap 5",
      load: async () => ({
        theme: (await import("@ourform/themes/bootstrap5")).bootstrap5Theme,
        builderTheme: (await import("@ourform/builder/themes/bootstrap5"))
          .bootstrap5BuilderTheme,
      }),
    },
  ],
});
```

Lazy loaders are host-owned, local/offline imports. Selection opens an accessible loading state;
failure preserves theme/focus and offers Retry. Destroy ignores late results. Theme registration is
instance-local, makes no network request itself, and never changes form JSON. Existing
`@ourform/theme-*` packages remain compatibility entry points during migration.

Generated script distribution provides `ourform-builder.<theme>.min.js` for each theme and
`ourform-builder.all-themes.min.js` for demos. Supply `assetBase` when deferred chunks live somewhere
other than the entry script directory. All chunks work with local/offline hosting and strict CSP.

## M09b host lock contract

`locked: {submit: "structure", customerId: "all", legacyRef: "key"}` matches stable ids or data keys.
`key` locks only the key. `structure` locks deletion, key/type and moves across data scopes while
allowing same-scope moves and other properties. `all` freezes editing/moving/deletion; JSON inspection
is read-only. A listed selector defaults to structure; readOnlyKeys is its compatibility shorthand.
These host-owned constraints are enforced by builder-core (`locked-component`), including imports,
and displayed through canvas/outline lock icons, explanatory disabled actions and protected editors.
See spec 10 for the owner decision; implementation acceptance is tracked in progress.md.

### Adding and settings history

With the default modal editor, palette additions stay private until Save. Save commits the component
and its settings as one Add command; Cancel, Escape and Close discard it and restore the previous
selection and focus. No schema event or history entry is published before Save. In drawer mode,
the addition commits immediately, later live edits have their own history steps, and Close retains it.
`editor: {openOnAdd: false}` adds defaults without opening settings. Paste, Duplicate and Wrap never
open settings and each commits once.

### Modes and appearance

The header switches Build, Data, Preview and JSON without remounting the form. Data shows the existing
submission JSON Schema and current sample answers. JSON applies only a validated definition. Save emits
`of-save` with `{definition}`; persistence belongs to your application and the builder makes no network
request. Logic mode remains disabled until M09c. Build uses active layout tabs; selecting a hidden field
in the outline reveals its tab. Component actions share toolbar, context-menu and shortcut handlers.

Use `palette: {groups: ["basic", "layout", "acme"], hidden: ["password"], order: {acme: 0}}` to filter
registered builder entries. Default Fields/Layouts metadata maps to Basic/Layout; object scopes appear
under Data. Empty-slot and hover/focus **+** buttons lazy-load a searchable mini palette with six
frequently used types from this editing session. Each button retains its exact parent, slot and
insertion index, and the menu lists only registered components accepted there. Modal additions from
either palette remain private until Save. Failure keeps selection/schema/history intact and exposes
Retry; `assetBase` self-hosting uses `features/quick-add.js` under the Settings offline/CSP contract.

Double-click a canvas caption or press Shift+F2 on its component to edit a literal label in place.
Enter commits one UpdateProperty history step, Escape cancels, and the data key stays unchanged. If
the component has `labelKey`, the action opens generated Settings so translated text is not replaced.

Host options also support `toolbar.actions` (the shared toolbar/context action allowlist),
`editor.tabs.hide` (case-insensitive group names), `editor.properties[type].hide` (metadata property
paths, optionally without the `properties.` prefix), `icons` (safe SVG node data by icon name),
and `messages` (for example `{"ofb.edit":"Configure"}`). `palette.order` orders groups, not components.
`chrome.mode`, `chrome.density` and `chrome.accent` affect chrome independently; `setChrome` restyles
an existing instance. At widths below 768px the workbench shows an accessible read-only form preview;
resizing retains schema/history and answers. The schema remains editable through the host API.

The complete mouse/keyboard twelve-field exercise and clean-checkout provisioning are in
[the builder author guide](../../apps/docs/builder-author-guide.md).

## Save acknowledgement and review behavior

Header Save emits `of-save` with `{definition}` and displays **Saving…**. The host persists that
snapshot and acknowledges it on the UI controller (not the headless `controller.builder`):

```ts
import type { FormDefinition } from "@ourform/schema";

// mount is the createBuilder host element; controller is its returned UI controller.
mount.addEventListener("of-save", async (event) => {
  const { definition } = (event as CustomEvent<{ definition: FormDefinition }>)
    .detail;
  try {
    await persistDefinition(definition); // customer-owned storage
    controller.markSaved(); // Saved <local time>
  } catch (error) {
    controller.markSaveFailed(
      error instanceof Error ? error.message : "Save failed",
    );
  }
});
```

Only one save is outstanding. New edits during saving remain unsaved after acknowledgement of the
older snapshot. Idle acknowledgements are ignored; calls after destroy throw like other mutations.
The demo simulates confirmation; the SDK itself makes no network call or storage write for form data.

Header **Theme** selects the form theme. **More → Builder look** chooses Match form / Neutral and
persists it in browser-profile storage. `preferenceKey` (default `ourform.builder.look`) lets hosts
namespace the preference per authenticated user. An explicit `chrome.theme` takes precedence at
creation, including pinned/custom themes. Storage denial leaves the active instance usable. The
header More menu also contains Appearance. Insert into and Layout to wrap in are in the selected
component’s More menu and keyboard workflows.

Selection follows focused outline/canvas components, including End/Up then Duplicate or Wrap.
Conditional/Disabled when and Calculated value use searchable sentence rows and a synchronized
secondary **Write as expression** view; there is no Apply step. Advanced expressions stay intact.
Display metadata adds Tooltip, Prefix/Suffix for value shells, Disabled and Read-only; locks remain
enforced. The header shows the type icon and location. Empty labels use registered type titles.

New Select additions have editable Option 1/Option 2; existing runtime defaults remain empty. Issues
flags empty Select/Radio options without rejecting a deliberate wire definition. A populated choice
needs a non-empty value and label, and duplicate values are refused with plain-language diagnostics.
Select and Radio Settings provide label/value rows, ordering, paste import, and an option-typed
default. Bulk Settings retains its existing generic metadata editor and does not load the specialized
choice editor.
The blank playground palette hides Employee lookup and Customer reference; `?demos` restores them.
Palette order favors common fields, and no unregistered future component is shown. M09b is approved;
M09b+ implementation and evidence are tracked in spec 10 and its milestone report.

Undo/Redo use `aria-disabled` instead of native disabling so exhausting history does not discard
keyboard focus. Disabled activation is a no-op. Ctrl/Cmd+Z announces an empty history from the
focused header button. Body-level undo/redo is enabled only when this is the sole builder; embedded
multiple instances scope shortcuts to their own roots. F6/Shift+F6 cycle header, palette, selected
canvas/outline regions and a visible toast action. Alt/Option+Z is not a builder shortcut.

The build uses pinned development-only Terser through tsup. Consumer-build gates are builder UI initial (excludes builder-core) ≤31,600, builder-core marginal
consumer contribution ≤7,300 and full minimal initial closure ≤67,400 Brotli bytes. The standalone
builder package ceiling is aligned at 31,600. Generated Settings is a
separate ≤8,000-byte lazy chunk and idle-preloads after first render unless
`settingsPreload: "none"`. `preload: "idle"` independently preloads Logic and JSON. See ADR-0018 and
ADR-0020 for entry ownership and aggregate budgets.

### Command feedback and narrow columns

Every successful command uses the same polite announcer and visible toast: Add, Duplicate, Delete,
Paste, Wrap, settings Save and public `controller.builder.dispatch` all replace earlier feedback.
Saving unchanged settings still announces completion without adding history. Move reports its final
slot position/count. Delete keeps a reachable Undo action for eight seconds, paused on hover/focus;
ordinary notices last five seconds. Expiry leaves the screen-reader message intact.

In narrow columns the toolbar shows Edit, Move, Duplicate, Delete and More. Copy, Paste and Edit JSON
remain in More; shortcuts are unchanged. Tag layout reserves the complete label before the key
suffix, with one outside-edge placement rule for selection and hover. At desktop creation the builder
always opens Build; view mode is not persisted. Below 768px it opens read-only Preview. Builder look
storage does not control this initial view.

## Declared builder caption

`ComponentModel.builder.caption` identifies the displayed inline-edit property and defaults to
`label` when omitted; `false` opts out. `defineField` and `defineLayout` accept `caption` with
the same meaning. Panel and Fieldset continue to use `node.label` for their heading and legend.
Inline editing is available only when the caption is visibly rendered. Enter or blur commits one
trimmed update, Escape cancels, and an empty caption is refused with a visible reason. A `labelKey`
opens Settings; editing never changes the data key.

## Command search and multi-selection

Ctrl/Cmd+K opens the command frame immediately; search and its schema index load on first use.
Search Add component, Jump to component or Actions. The 500-field index is cached until the schema
changes; results do not block typing. Escape restores focus. Failed loading shows a reason and Retry.

Cmd/Ctrl+click toggles members on the canvas or outline. Shift+click and Shift+Up/Down extend the
range through visible expanded outline rows. The outline is a multiselect tree, canvas selection
mirrors it, and changes are announced. Structural actions normalize a selected ancestor/descendant
to the ancestor; property changes use the exact selection. Undo/redo restore both schema and the
before/after selection without an extra history entry.

Copy/Cut/Paste, Duplicate, Delete, Move and Wrap act on the whole ordered selection as one undo step.
Paste rechecks every slot, lock, id and key; a refused member refuses the complete operation.
Clipboard access is synchronous in its user gesture. Delete and Required remain immediate.
A cross-scope move is refused atomically. Lock refusals name blockers and offer Deselect locked
components. Actions supporting one component are disabled with a reason for multiple selection.

Edit selected components opens a lazy, generated bulk editor with only shared visible properties.
Mixed values are identified without replacing them until edited. Save applies all supported edits as
one command; Cancel discards the draft. Unsupported members or locks refuse the whole change.
Bulk-editor/Retry closure is limited to 4,750 bytes; command search to 4,500, quick-add to 3,750.

### Bulk planning and Data loading

Bulk Move/Wrap/Duplicate/Paste preparation and the Data inspector body are separate lazy features.
`planningPreload: "idle"` and `dataPreload: "idle"` are the defaults; set either to `"none"` to
load only on activation. Together with `settingsPreload: "none"` and `preload: "none"`, they make
no idle feature requests. Idle imports never mount panels or mutate schema/history. Bulk Delete,
Required, selection, Shift+arrows, clipboard access and pointer dragging remain immediate.
A cold bulk action opens an accessible busy dialog; Escape/close cancels without mutation. Failure
shows its reason and Retry; a changed schema refuses pending preparation. Data mode shares the
loading/error/Retry contract. Leaving the mode or destroying the builder cancels late mounting.
Self-host `features/bulk-plan{,-retry}.js` and `features/data{,-retry}.js` with the other emitted assets
under `assetBase`; they work with offline local assets and strict CSP without executable form JSON.

M09c prototype setup always registers the opt-in core/logic capability on its per-instance engine
before compiling definitions. Existing host registration is preserved; it is never replaced. This
runtime inclusion is initial even while the Logic/map authoring screens are closed. Their new UI is
not delivered by the runtime prototype. Owner-approved consumer gates are enforced; the enabled full
ceiling is 74,500, builder UI 32,600 and builder-core 8,300. Delivery review remains pending.

### M09c Build influence metadata

Build's Controls count includes unique value fields reached through the compiled data graph and
active root-rule state/property relationships. Visibility/disabled/read-only actions on a layout
include its field subtree. A label-only layout property does not control its children, and changing
a field caption does not control unchanged legacy value dependants. Disabled rules do not contribute.
Legal self-reading state rules count their own field without creating a data cycle. Per-form metadata
and count results are cached; no raw expression is reparsed on a canvas render or ordinary form edit.

Root-rule visibility info chips use the position-zero legacy condition, later matching show/hide
contributions, explicit otherwise actions and ancestor visibility. The display expression is cached;
it never changes the saved definition or evaluates a rule itself. Forms without relevant root
visibility keep their previous legacy chip behavior. Disabled rules do not change the chip.

Try the root-rule badges and inherited visibility chips in the playground at
`http://127.0.0.1:4173/builder.html?signals&theme=material` (all five registered themes work).
The shared `fixtures/forms/logic/build-signals.json` drives the demo, unit and browser proof.
No Logic/map UI request is needed for these initial Build signals.

## Root Logic authoring (M09c)

Use the header Logic tab for root rules, searchable category filters, sentence/raw conditions,
When/If/Then/Otherwise actions and a service-isolated test panel. Valid edits are atomic UpdateLogic
commands; invalid drafts never change history. Generated Settings → Logic lists component-related rules
and offers Add logic, refusing navigation until a dirty modal draft is saved or cancelled. Builder always
registers core/logic; normal form hosts and Node validation opt in separately.

The dependency map loads as a separate request immediately after interactive Logic mount. Build never
loads either body; idle preload imports Logic/JSON without mounting or fetching the map. Loading/failure/
Retry and lifecycle cancellation use the normal feature contract. Deploy the complete asset directory,
including features/logic{,-retry}.js and features/map{,-retry}.js, under assetBase when configured. All
styles use the instance nonce/token sheet. Angular strict CSP uses the AOT CLI example, rather than the
Vite JIT development host. See the [author guide](../../apps/docs/builder-author-guide.md) for a full task,
tester exclusions and browser/Node registration.

Current M09c consumer ceilings (Brotli, ADR-0022; supersede historical checkpoint figures above):
UI32,600 / builder-core8,300 / enabled full77,200 / no-logic form29,200 / opt-in increment7,000;
Logic11,750 / map10,000 / Settings8,000 (planned Logic-tab allowance up to8,400 if measured) /
bulk4,750; aggregate Logic/JSON/map28,000 and with Settings36,000. Other limits remain unchanged.

M09e validation Settings show a literal Error message for each active rule and put its optional
Translation key under Advanced. These controls edit the existing `validation.messages` and
`validation.messageKeys` wire maps; the bulk editor intentionally omits them.
