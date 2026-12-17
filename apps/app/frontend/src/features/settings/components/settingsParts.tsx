import { useQuery } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import {
  Combobox, ConfirmDialog, Field, FormColumns, RadioGroup, Select, cn,
  type ComboboxLabels, type SecretInputLabels, FIELD_PAIR,
} from '@/components/ui/kit'
import { providersApi } from '../services/providersApi'
import { useResolved } from '../pages/shared'
import { useProviderModels } from '../hooks/useProviderModels'
import { useSettingGroup } from '../hooks/useSettingGroup'
import { keys } from '@/services/queryKeys'
import { useTranslation } from '@/i18n'
import type { TabProps } from '../pages/shared'

// The parts several Settings tabs share - a radio-choice field, a provider-and-model pair, the
// named confirmation, the translated kit labels. Split out of SettingsModal.tsx with the tabs on
// 2026-10-14.

// The kit SecretInput's and Combobox's words, translated. Kit components cannot call t().
export function useSecretLabels(): SecretInputLabels {
  const { t } = useTranslation()
  return { reveal: t('Reveal value'), hide: t('Hide value'), show: t('Show value') }
}

export function useModelComboboxLabels(): ComboboxLabels {
  const { t } = useTranslation()
  return { loading: t('Loading models...'), failed: t('Could not load models'), empty: t('No models found') }
}

/**
 * A field that is a set of radio choices: its name over the kit RadioGroup, its one-line hint
 * under it. `options` carry ENGLISH labels (the const arrays in each tab, each with a DYNAMIC entry
 * in check-catalogs.mjs) and are translated here - unless `translated`, for labels the caller
 * built in the reader's language ("30 days"). `figures` when the choices are numbers (8k, 128k).
 */
export function ChoiceField({ label, hint, ariaLabel, value, onChange, options, translated, horizontal, figures, disabled }: (
  // A field's name always comes with its one-line caption (the maintainer, 2026-12-09: "Some settings has subtitle,
  // while some not"). With no name of its own - the only field of a section, whose heading and caption are its name
  // and hint - the choices are still named for a screen reader, by `ariaLabel`.
  | { label: string; hint: ReactNode; ariaLabel?: never }
  | { label?: never; hint?: never; ariaLabel: string }
) & {
  value: string
  onChange: (v: string) => void
  options: { key: string; label: string }[]
  translated?: boolean
  horizontal?: boolean
  figures?: boolean
  disabled?: boolean
}) {
  const { t } = useTranslation()
  return (
    <Field label={label} hint={hint}>
      <RadioGroup
        ariaLabel={label ?? ariaLabel}
        value={value}
        onChange={onChange}
        options={options.map(o => ({ value: o.key, label: translated ? o.label : t(o.label) }))}
        horizontal={horizontal}
        figures={figures}
        disabled={disabled}
      />
    </Field>
  )
}

/**
 * Removing something with a name, confirmed: the kit ConfirmDialog in its danger tone, saying
 * "Are you sure you want to delete <name>?" with what is lost under it - the name as the dialog's
 * `subject`, in the kit's own emphasis. Every label arrives translated.
 */
export function RemoveConfirm({ name, title, verb, confirmLabel, pendingLabel, consequences, pending, onConfirm, onCancel }: {
  name: string
  title: string
  verb: string
  confirmLabel: string
  pendingLabel?: string
  consequences: string[]
  pending?: boolean
  onConfirm: () => void
  onCancel: () => void
}) {
  const { t } = useTranslation()
  return (
    <ConfirmDialog
      title={title}
      // Split at the name rather than interpolating it, so the name keeps its own weight. The
      // trailing "?" reads correctly in English and Vietnamese alike.
      description={t('Are you sure you want to {verb}', { verb })}
      subject={`${name}?`}
      consequences={consequences}
      confirmLabel={confirmLabel}
      cancelLabel={t('Cancel')}
      pendingLabel={pendingLabel}
      pending={pending}
      onConfirm={onConfirm}
      onCancel={onCancel}
    />
  )
}

// A provider and its model, side by side. The ONE shape for both, everywhere the pair appears -
// agent, deployed agent, OCR, query expansion, reranking and embedding, six places that had six
// near-identical copies of the same twenty lines.
//
// A DROPDOWN, not a row of radios. There are nine providers: as radio pills they wrapped onto
// three lines and gave a closed single-choice list more visual weight than anything else on the
// tab, including the model it governs. A dropdown is the control for "pick one of a fixed list
// you already know", and it collapses to one line.
//
// SIDE BY SIDE because they are one decision, not two. A model belongs to a provider - changing
// the provider re-fetches this very list - so stacking them put a heading, a control, and another
// heading between two halves of the same choice.
//
// SAVED AS ONE, when the person leaves the pair (the click-to-edit rule, 2026-11-02): a provider with
// the model of the one before, or with none yet, is not a choice anybody made, so neither half is
// written until the person has left both - useSettingGroup.
export function ProviderModelRow({
  role, providerLabel, providerHint, modelLabel, modelPlaceholder, modelHint, pending,
}: {
  role: string
  providerLabel: string
  // The provider field's caption, ALREADY TRANSLATED - every field has one (2026-12-09). While no provider is
  // configured it gives way to where to add one.
  providerHint: ReactNode
  modelLabel: string
  modelPlaceholder: string
  // The model field's hint, under its label (the field rule of 2026-10-29 - it was a caption under
  // the pair, after both controls), ALREADY TRANSLATED. The roles that need one: OCR (must be
  // vision-capable) and the guardrail. It
  // was looked up a second time here, so a Vietnamese hint was used as a key - right only by luck.
  // FormColumns keeps the two controls level whichever of them has words over it.
  modelHint: ReactNode
} & TabProps) {
  const { t } = useTranslation()
  const modelLabels = useModelComboboxLabels()
  // The stored value is a provider INSTANCE id. No default: on a deployment with nothing
  // configured the select is genuinely empty, and inventing a default here would show a provider
  // that was never chosen.
  const group = useSettingGroup()
  const savedProvider = useResolved(role, 'provider', pending, '')
  const savedModel = useResolved(role, 'model', pending)
  const provider = group.value(role, 'provider', savedProvider)
  const model = group.value(role, 'model', savedModel)
  const asked = provider
  const { options: modelOptions, status: modelStatus, errorText: modelsError, onOpen: openModels } = useProviderModels(asked)
  // With no provider there is nothing to ask - the list says what to do first rather than asking
  // /providers//models and reporting "Failed to load models".
  const comboboxLabels = asked ? modelLabels : { ...modelLabels, empty: t('Choose a provider first') }
  // EVERY configured instance, for every role - this list is deliberately unfiltered. The backend
  // no longer declares which protocol can serve which role (see ProviderProtocol): a pairing the
  // adapters cannot honor fails when it is used and says so, which tells an operator more than an
  // option quietly missing from a dropdown ever did.
  const { data: eligible = [], isSuccess: instancesLoaded } = useProviderInstances()

  // A role can still point at an instance that has since been DELETED. Showing the select as
  // though nothing were chosen would hide that; it stays on a value it cannot name, so say so.
  // Only once the list has ANSWERED - while it loads, `eligible` is empty and every configured
  // role read as pointing at a deleted provider for a moment.
  const selectedMissing = instancesLoaded && provider !== '' && !eligible.some(p => p.id === provider)

  return (
    <div className="space-y-3" {...group.bind}>
      {/* One column below sm: at that width the two controls would each be too narrow to show a
          model name, which is the longest string either of them ever holds. */}
      <FormColumns className={cn(FIELD_PAIR, 'items-start')}>
        <Field
          label={t(providerLabel)}
          error={selectedMissing ? t('The selected provider no longer exists. Choose another provider.') : undefined}
          hint={instancesLoaded && eligible.length === 0 ? t('Add a provider on the AI Providers tab.') : providerHint}
        >
          {id => <Select
            id={id}
            value={provider}
            // CHANGING THE PROVIDER CLEARS THE MODEL. A model name is only meaningful inside one
            // provider's catalogue, so carrying `gpt-4o` across to an Ollama instance leaves a
            // selection that reads as chosen, survives Save, and fails at the first call with an
            // error about a model the user can see named right there in the box. The empty value
            // clears it on the server too (the window's save deletes an empty field) rather than
            // leaving it at whatever was stored.
            onChange={v => {
              group.set({ prefix: role, field: 'provider', value: v }, { saved: savedProvider })
              group.set({ prefix: role, field: 'model', value: '' }, { saved: savedModel })
            }}
            options={[
              { value: '', label: eligible.length === 0 ? t('No providers configured') : t('Select a provider') },
              ...eligible.map(p => ({ value: p.id, label: p.name })),
            ]}
          />}
        </Field>
        <Field label={t(modelLabel)} hint={modelHint}>
          {id => (
            <Combobox
              id={id}
              value={model}
              onChange={v => group.set({ prefix: role, field: 'model', value: v }, { saved: savedModel })}
              placeholder={modelPlaceholder}
              options={modelOptions}
              // With no provider nothing is asked, so the list never leaves 'idle' - and the kit draws
              // its `empty` line only for a list that ANSWERED. It opened as an empty sliver under the
              // field (the 2026-12-09 UX audit); answered-and-empty is what it is, so it says so.
              status={asked ? modelStatus : 'success'}
              errorText={modelsError}
              onOpen={openModels}
              labels={comboboxLabels}
            />
          )}
        </Field>
      </FormColumns>
    </div>
  )
}

export function useProviderInstances() {
  return useQuery({
    queryKey: keys.providerInstances(),
    queryFn: providersApi.list,
  })
}

export function useProviderProtocols() {
  return useQuery({
    queryKey: keys.providerProtocols(),
    queryFn: providersApi.listProtocols,
    staleTime: Infinity,
  })
}

