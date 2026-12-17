import { useState, useEffect, useMemo } from 'react'
import { MarkdownField } from '@/components/ui/MarkdownField'
import { EditableText } from '@/components/ui/kit'
import { EditableMarkdown } from '@/components/ui/EditableMarkdown'
import { quietly } from '@/components/ui/AutosaveFields'
import { useAutosave } from '@/components/ui/useAutosave'
import { SaveStatus } from '@/components/ui/kit'
import { commaList, sameSet } from '@/components/ui/kit'
import { useQuery, useMutation } from '@tanstack/react-query'
import { Plus, Trash2 } from 'lucide-react'
import {
  Badge, Button, Chip, ConfirmDialog, DialogBody, DialogFooter, DialogHeader, EmptyState, FadeSwap, Field, FormColumns, FormStack, Input, List, ListRow, OptionalLabel, Presence, SettingsSection, SettingsSections, SwitchRow, Textarea, HoverActions, useContextMenu,
} from '@/components/ui/kit'
import { PagedItems } from '@/components/ui/ListPager'
import { ListSkeleton, TitleAction } from '../pages/shared'
import { skillsApi, type SkillSummary, type SkillDetail } from '../services/skillsApi'
import { useShake } from '@/components/ui/kit'
import { useDebounce } from '@/hooks/useDebounce'
import { useMentionSuggestions } from '@/features/chat/hooks/useMentionSuggestions'
import { useThemeStore } from '@/store/themeStore'
import { useToastStore } from '@/store/toastStore'
import { queryClient } from '@/app/QueryClient'
import { keys } from '@/services/queryKeys'
import { useTranslation } from '@/i18n'
import { ModalShell, useFormDirty } from '@/components/ui/ModalShell'
import { catalogTypeName } from '@/features/indexing/utils/catalogRegistry'
import { withReason } from '@/services/apiError'
import { toolDisplayName } from '@/features/chat/utils/toolDisplayName'
import { SearchPickField, type SearchPickWords } from './SearchPickField'

// The left column of a skill's dialog: from lg a column of the panel's height, the chosen tools taking what the short
// fields leave and scrolling inside it.
const LEFT_COLUMN = 'min-w-0 lg:min-h-0 lg:flex lg:flex-col'

// Every field is the kit's - Input, Textarea, the search-and-choose box's FIELD_BASE - so a skill's text boxes are
// cut into the panel like every other field in Settings (F22 of the 2026-09-30 review: they were a
// `bg-surface` recipe of their own, then a FIELD_BASE textarea class retyped here).

// - Skills tab -
//
// Open to every user (no admin gate) - see pages/index.{desktop,server}.tsx. Everyone can create
// and manage their own skills; skills owned by other users (or official/shared ones) are listed
// too but only editable when the backend's `canEdit` flag says so.

export function SkillsTab() {
  const { t } = useTranslation()
  const addToast = useToastStore(s => s.addToast)
  const { data: skills = [], isLoading } = useQuery({ queryKey: keys.chatSkills(), queryFn: skillsApi.list })
  const [modalTarget, setModalTarget] = useState<'new' | SkillSummary | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<SkillSummary | null>(null)

  const remove = useMutation({
    mutationFn: (id: string) => skillsApi.remove(id),
    onSuccess: () => {
      setDeleteTarget(null)
      queryClient.invalidateQueries({ queryKey: keys.chatSkills() })
      addToast(t('Skill deleted'), 'success')
    },
    onError: (e: unknown) => addToast(withReason(t('Could not delete skill'), e), 'danger'),
  })

  // THREE GROUPS, each named once (F8 of the 2026-09-30 review): yours, the ones Proxyma ships,
  // and the ones other people shared. "Made by Proxyma" used to be a solid badge on every one of a
  // dozen rows, beside the same document icon on every row - repetition that read as decoration
  // and made the list look like an ad for itself. A heading says it once.
  const productName = useThemeStore(s => s.branding.productName)
  const mySkills = skills.filter(s => s.mine)
  const officialSkills = skills.filter(s => !s.mine && s.official)
  const sharedSkills = skills.filter(s => !s.mine && !s.official)
  const noSkills = skills.length === 0
  const groups: { key: string; title: string; caption: string; rows: SkillSummary[] }[] = [
    { key: 'mine', title: t('My skills'), caption: t('Skills you wrote yourself.'), rows: mySkills },
    { key: 'official', title: t('Made by {product}', { product: productName }), caption: t('Skills that come with {product}.', { product: productName }), rows: officialSkills },
    { key: 'shared', title: t('Shared'), caption: t('Skills other people shared with you.'), rows: sharedSkills },
  ].filter(g => g.rows.length > 0)

  return (
    // The introduction is SettingsSections' intro, as on every tab that opens with one.
    <SettingsSections intro={t('Instructions the agent loads when needed.')}>
      <TitleAction>
        <Presence show={!isLoading && !noSkills} collapse={false}>
          <Button onClick={() => setModalTarget('new')}>
            <Plus size={14} aria-hidden="true" />
            {t('Add skill')}
          </Button>
        </Presence>
      </TitleAction>

      {/* Tour anchor on the SKILLS THEMSELVES, not on the caption above them - and on a wrapper
          that is always in the DOM, so the step still has something to point at while the list is
          loading or empty (a first-run install has only the seeded skills, and a fresh server
          deployment may have none at all). Anchoring the list itself would leave the step
          unanchored in exactly the case a first-run walkthrough is most likely to hit. */}
      <div data-tour-id="tour-settings-skills">
      <FadeSwap swapKey={isLoading ? 'loading' : noSkills}>
      {isLoading ? (
        <ListSkeleton count={3} />
      ) : noSkills ? (
        // EMPTY STATE: the sentence and its one action (F12).
        <EmptyState
          title={t('No skills yet.')}
          action={(
            <Button onClick={() => setModalTarget('new')}>
              <Plus size={14} aria-hidden="true" />
              {t('Add skill')}
            </Button>
          )}
        >
          {t('Instructions the agent loads only for relevant questions.')}
        </EmptyState>
      ) : (
        // Each group a SUBSECTION - ruled off from the one above with the tighter subsection rhythm,
        // so the three read as parts of one list rather than as the page's sections.
        <div>
          {groups.map(g => (
            <SettingsSection key={g.key} title={g.title} caption={g.caption} gap="list" className="settings-subsection">
              {/* Each group twenty a page (LIST_PAGE_SIZE), in the browser - the composer's skills
                  menu reads the same list whole. */}
              <PagedItems items={g.rows}>
                {page => (
                  <List>
                    {page.map(s => (
                      <SkillRow
                        key={s.id}
                        skill={s}
                        onEditClick={() => setModalTarget(s)}
                        onDeleteClick={() => setDeleteTarget(s)}
                      />
                    ))}
                  </List>
                )}
              </PagedItems>
            </SettingsSection>
          ))}
        </div>
      )}
      </FadeSwap>
      </div>

      {modalTarget && (
        <SkillModal
          skill={modalTarget === 'new' ? null : modalTarget}
          readOnly={modalTarget !== 'new' && !modalTarget.canEdit}
          onClose={() => setModalTarget(null)}
        />
      )}

      {deleteTarget && (
        <ConfirmDialog
          title={t('Delete skill')}
          description={t('Are you sure you want to {verb}', { verb: t('delete') })}
          subject={`${deleteTarget.name}?`}
          confirmLabel={t('Delete')}
          cancelLabel={t('Cancel')}
          pendingLabel={t('Deleting...')}
          pending={remove.isPending}
          onConfirm={() => remove.mutate(deleteTarget.id)}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </SettingsSections>
  )
}

// Clicking the row opens the modal (edit form for canEdit rows, read-only view otherwise - see
// SkillModal's `readOnly` prop) - the detail body is only ever fetched once the modal actually
// needs it. Delete is rendered for rows the caller can DELETE, which is narrower than canEdit: a
// built-in product skill is editable but permanent (see ChatSkillService), so it shows no Delete at
// all rather than one that 403s.
//
// The row is the kit ListRow that opens AND carries an action: its text is the button, and Delete
// sits beside it rather than inside it - a button cannot hold another button.
function SkillRow({ skill, onEditClick, onDeleteClick }: {
  skill: SkillSummary
  onEditClick: () => void
  onDeleteClick: () => void
}) {
  const { t } = useTranslation()
  // Delete is its right-click menu, for a row opens by a click; the "..." shows on hover and focus, always on a phone
  // (the maintainer, 2026-12-04: "We should try to use it as much as possible to simplify the UI").
  const menu = useContextMenu({
    label: t('Actions for {name}', { name: skill.name }),
    groups: [[skill.canDelete && { label: t('Delete'), icon: <Trash2 size={16} aria-hidden="true" />, danger: true, onSelect: onDeleteClick }]],
  })
  return (
    <div ref={menu.ref}>
      <ListRow
        onClick={onEditClick}
        chevron
        title={skill.name}
        meta={(skill.mine && skill.shared) || skill.tags.length > 0 ? (
          <>
            {/* Only on YOUR skills: the other groups' headings already say who made or shared a
                skill, but whether one of your own is shared is a fact about that row alone. */}
            {skill.mine && skill.shared && <Badge label={t('Shared')} variant="outline" size="sm" />}
            {/* A tag is a word the user typed - a Chip, not an upper-case status Badge. */}
            {skill.tags.map(tag => <Chip key={tag} label={tag} />)}
          </>
        ) : undefined}
        caption={skill.shortDescription && <span className="block truncate">{skill.shortDescription}</span>}
        action={skill.canDelete && <HoverActions>{menu.more}</HoverActions>}
      />
      {menu.menu}
    </div>
  )
}

// Exported so the chat page's attach-skill menu can reuse this exact form for creating a new skill
// inline.
//
// TWO DIALOGS BEHIND ONE NAME (the maintainer, 2026-11-02): ADDING a skill is a form with its Save
// button; an EXISTING skill the reader may change is edited where it is read, field by field, each
// saved as it is left (SkillEditDialog). A skill the reader may only read is the form's read-only view.
export function SkillModal({ skill, onClose, readOnly = false, onSaved }: {
  skill: SkillSummary | null
  onClose: () => void
  readOnly?: boolean
  // Fired with the created skill right before onClose - lets a caller (e.g. the chat page's attach
  // menu) auto-select a skill it just created without duplicating this form - and with an existing
  // skill each time one of its fields is saved.
  onSaved?: (skill: SkillDetail) => void
}) {
  if (skill && !readOnly) return <SkillEditDialog skill={skill} onClose={onClose} onSaved={onSaved} />
  return <SkillForm skill={skill} onClose={onClose} onSaved={onSaved} />
}

/** What an existing skill's dialog saves: the update request, a field at a time over the rest. */
interface SkillFields {
  name: string
  shortDescription: string
  detail: string
  tags: string[]
  tools: string[]
  connectorNames: string[]
  shared: boolean
}

/**
 * AN EXISTING SKILL, EDITED IN PLACE. Every field is the skill's own value, click-to-edit or a control
 * that saves as it changes; the update endpoint takes the whole skill, so each save sends it whole with
 * the one field changed (useAutosave). Nothing opens for editing until the detail has arrived - a save
 * built before it would blank the detail, tags, tools and connectors. No footer: there is nothing left
 * to save when the dialog closes.
 */
function SkillEditDialog({ skill, onClose, onSaved }: {
  skill: SkillSummary
  onClose: () => void
  onSaved?: (skill: SkillDetail) => void
}) {
  const { t } = useTranslation()
  const addToast = useToastStore(s => s.addToast)
  const { data: existing } = useQuery({ queryKey: keys.chatSkill(skill.id), queryFn: () => skillsApi.get(skill.id) })
  const [restoring, setRestoring] = useState(false)

  const base = useMemo<SkillFields | undefined>(() => existing && {
    name: existing.name,
    shortDescription: existing.shortDescription,
    detail: existing.detail,
    tags: existing.tags,
    tools: existing.tools,
    connectorNames: existing.connectorNames,
    shared: existing.shared,
  }, [existing])

  const { value, save, status } = useAutosave<SkillFields>(base, async next => {
    const saved = await skillsApi.update(skill.id, next)
    queryClient.invalidateQueries({ queryKey: keys.chatSkills() })
    queryClient.invalidateQueries({ queryKey: keys.chatSkill(skill.id) })
    onSaved?.(saved)
    return {
      name: saved.name, shortDescription: saved.shortDescription, detail: saved.detail, tags: saved.tags,
      tools: saved.tools, connectorNames: saved.connectorNames, shared: saved.shared,
    }
  }, { failure: t('Could not update skill') })

  // Until the detail arrives, the summary's own fields stand in - shown, not yet editable.
  const v: SkillFields = value ?? {
    name: skill.name, shortDescription: skill.shortDescription, detail: '', tags: skill.tags,
    tools: [], connectorNames: [], shared: skill.shared,
  }
  const loaded = value !== undefined

  // The skill's seeded original, written at once: an action pressed on purpose, like Delete, and said
  // in a toast. Tools, connectors and sharing are left alone - those are configuration an admin chose
  // for this deployment, not part of the authored text the default describes.
  async function restoreDefault() {
    setRestoring(true)
    try {
      let d: { name: string; shortDescription: string; detail: string }
      try {
        d = await skillsApi.getDefault(skill.id)
      } catch (e) {
        addToast(withReason(t('Could not load the default for this skill'), e), 'danger')
        return
      }
      try {
        await save({ name: d.name, shortDescription: d.shortDescription, detail: d.detail })
        addToast(t('Default restored'), 'success')
      } catch {
        // Refused: useAutosave has said why, and the skill is as it was.
      }
    } finally {
      setRestoring(false)
    }
  }

  return (
    <ModalShell onClose={onClose} initialFocus="panel" size="wide" fill ariaLabel={t('Edit skill')}>
      {() => (<>
        <DialogHeader
          title={t('Edit skill')}
          subtitle={t('Instructions the agent loads only for relevant questions.')}
          actions={<>
            <SaveStatus word={status} />
            {skill.hasDefault && (
              // Built-in skills are seeded create-if-absent, so once edited nothing ever puts them back.
              // Only offered where a seeded original actually exists (hasDefault).
              <Button variant="hyperlink" onClick={restoreDefault} disabled={restoring || !loaded}>
                {restoring ? t('Restoring...') : t('Restore default')}
              </Button>
            )}
          </>}
        />
        {/* The same two columns as the form below: the short fields and what the skill reaches for,
            then Detail - which fills its column and scrolls inside itself. */}
        <DialogBody scroll className="flex flex-col">
          <FormColumns cols={2} ratio="2:3" from="md" density="columns" className="md:grid-rows-1 lg:flex-1 lg:min-h-0">
          <FormStack className={LEFT_COLUMN}>
            <Field label={t('Name')} description={t('A short name others will see.')}>
              <EditableText
                value={v.name}
                label={t('Name')}
                placeholder={t('e.g. Jira Workflow')}
                editable={loaded}
                required={t('Name is required')}
                onCommit={name => save({ name })}
              />
            </Field>
            <Field label={t('Short description')} description={t('Sent with every prompt; keep the description short.')}>
              <EditableText
                value={v.shortDescription}
                label={t('Short description')}
                placeholder={t('Shown to the agent in every system prompt')}
                multiline
                editable={loaded}
                required={t('Short description is required')}
                onCommit={shortDescription => save({ shortDescription })}
              />
            </Field>
            <Field label={<OptionalLabel word={t('optional')}>{t('Tags')}</OptionalLabel>} description={t('Comma-separated.')}>
              <EditableText
                value={v.tags.join(', ')}
                label={t('Tags')}
                placeholder="jira, reporting"
                editable={loaded}
                onCommit={text => {
                  const tags = commaList(text)
                  return sameSet(tags, v.tags) ? undefined : save({ tags })
                }}
              />
            </Field>
            <SkillConnectorsField
              names={v.connectorNames}
              disabled={!loaded}
              optional
              onAdd={n => { if (!v.connectorNames.includes(n)) quietly(save({ connectorNames: [...v.connectorNames, n] })) }}
              onRemove={n => quietly(save({ connectorNames: v.connectorNames.filter(x => x !== n) }))}
            />
            <SkillToolsField
              picked={v.tools}
              disabled={!loaded}
              optional
              onAdd={n => { if (!v.tools.includes(n)) quietly(save({ tools: [...v.tools, n] })) }}
              onRemove={n => quietly(save({ tools: v.tools.filter(x => x !== n) }))}
            />
            {!skill.official && (
              <SwitchRow
                className="py-0"
                title={t('Shared')}
                caption={t('Every user can see and use this skill.')}
                checked={v.shared}
                onChange={shared => quietly(save({ shared }))}
                disabled={!loaded}
              />
            )}
          </FormStack>
          <Field
            label={t('Detail')}
            description={t('Loaded only when this skill is needed.')}
            className="md:min-h-0"
          >
            {id => (
              <EditableMarkdown
                id={id}
                fill
                value={v.detail}
                onCommit={detail => save({ detail })}
                placeholder={t('Steps the agent follows with this skill...')}
                rows={10}
                editable={loaded}
                className="md:min-h-64"
              />
            )}
          </Field>
          </FormColumns>
        </DialogBody>
      </>)}
    </ModalShell>
  )
}

/**
 * A NEW SKILL'S FORM, and a skill the reader may only read: every field held here until Save.
 * Sharing is not on the new one - a brand-new skill always starts private server-side, so create()
 * never sends it.
 */
function SkillForm({ skill, onClose, onSaved }: {
  skill: SkillSummary | null
  onClose: () => void
  onSaved?: (skill: SkillDetail) => void
}) {
  const { t } = useTranslation()
  const addToast = useToastStore(s => s.addToast)
  // A skill passed in here is one the reader may only read.
  const readOnly = skill !== null
  const { data: existing } = useQuery({
    queryKey: keys.chatSkill(skill?.id ?? ''),
    queryFn: () => skillsApi.get(skill!.id),
    enabled: readOnly,
  })

  const [name, setName] = useState(skill?.name ?? '')
  const [nameError, setNameError] = useState('')
  const nameShake = useShake()
  const [shortDescription, setShortDescription] = useState(skill?.shortDescription ?? '')
  const [shortDescriptionError, setShortDescriptionError] = useState('')
  const shortDescriptionShake = useShake()
  const [detail, setDetail] = useState('')
  const [tagsInput, setTagsInput] = useState('')
  const [tools, setTools] = useState<string[]>([])
  const [connectorNames, setConnectorNames] = useState<string[]>([])

  // What the form holds, against what it opened with. Tools and connectors are sets as far as the
  // user is concerned, so unticking one and ticking it again is not a change.
  const formValues = {
    name, shortDescription, detail, tagsInput,
    tools: [...tools].sort(), connectorNames: [...connectorNames].sort(),
  }
  const { dirty: formDirty } = useFormDirty(formValues)
  const dirty = !readOnly && formDirty

  // The read-only view fills in once the detail arrives.
  useEffect(() => {
    if (existing) {
      setDetail(existing.detail)
      setTagsInput(existing.tags.join(', '))
      setTools(existing.tools)
      setConnectorNames(existing.connectorNames)
    }
  }, [existing])

  const save = useMutation({
    mutationFn: () => skillsApi.create({ name, shortDescription, detail, tags: commaList(tagsInput), tools, connectorNames }),
    onSuccess: (saved) => {
      queryClient.invalidateQueries({ queryKey: keys.chatSkills() })
      onSaved?.(saved)
      onClose()
    },
    onError: (e: unknown) => addToast(withReason(t('Could not create skill'), e), 'danger'),
  })

  const handleSave = () => {
    const trimmedName = name.trim()
    const trimmedShortDescription = shortDescription.trim()
    let valid = true
    if (!trimmedName) {
      setNameError(t('Name is required'))
      nameShake.trigger()
      valid = false
    } else {
      setNameError('')
    }
    if (!trimmedShortDescription) {
      setShortDescriptionError(t('Short description is required'))
      shortDescriptionShake.trigger()
      valid = false
    } else {
      setShortDescriptionError('')
    }
    if (!valid) return
    save.mutate()
  }

  return (
    <ModalShell
      onClose={onClose}
      closable={!save.isPending}
      dirty={dirty}
      initialFocus={readOnly ? 'panel' : 'first-field'}
      size="wide"
      fill
      // Named by what it holds, like every dialog - it opened with no accessible name.
      ariaLabel={readOnly && skill ? skill.name : t('Add skill')}
    >
      {requestClose => (<>
        <DialogHeader title={readOnly && skill ? skill.name : t('Add skill')} subtitle={t('Instructions the agent loads only for relevant questions.')} />
        {/* TWO COLUMNS FROM md (the maintainer, 2026-12-13 - three from lg since 2026-09-27, the middle one a checkbox
            per tool): on the left the short fields and then what the skill reaches for - connectors and tools, each a
            search with only what is chosen listed under it - and Detail on the right, taking the room the middle column
            had. No dialog scrolls (DIA-4): from lg the panel has a fixed height, and the two things of unknown length
            fill their column and scroll inside it - the chosen tools and the Detail text. One column below md, in the
            same order, where the body is the one region that scrolls. */}
        <DialogBody scroll className="flex flex-col">
          <FormColumns cols={2} ratio="2:3" from="md" density="columns" className="md:grid-rows-1 lg:flex-1 lg:min-h-0">
          <FormStack className={LEFT_COLUMN}>
            <Field label={t('Name')} description={t('A short name others will see.')}>
              {id => (
                <Input
                  id={id}
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder={readOnly ? undefined : t('e.g. Jira Workflow')}
                  error={nameError}
                  shake={nameShake.shaking}
                  // READ-ONLY, NOT DISABLED (2026-11-16): a skill nobody may change is still read - disabled drew its
                  // name at 40%, faint as a placeholder. Its example words go too, so an empty field is not read as one.
                  readOnly={readOnly}
                />
              )}
            </Field>
            <Field label={t('Short description')} description={t('Sent with every prompt; keep the description short.')}>
              {id => (
                <Textarea
                  id={id}
                  value={shortDescription}
                  onChange={e => setShortDescription(e.target.value)}
                  placeholder={readOnly ? undefined : t('Shown to the agent in every system prompt')}
                  rows={2}
                  readOnly={readOnly}
                  error={shortDescriptionError || undefined}
                  shake={shortDescriptionShake.shaking}
                />
              )}
            </Field>
            <Field label={readOnly ? t('Tags') : <OptionalLabel word={t('optional')}>{t('Tags')}</OptionalLabel>} description={t('Comma-separated.')}>
              {id => (
                <Input
                  id={id}
                  value={tagsInput}
                  onChange={e => setTagsInput(e.target.value)}
                  placeholder={readOnly ? undefined : 'jira, reporting'}
                  readOnly={readOnly}
                />
              )}
            </Field>
            <SkillConnectorsField
              names={connectorNames}
              disabled={readOnly}
              optional={!readOnly}
              onAdd={n => setConnectorNames(prev => prev.includes(n) ? prev : [...prev, n])}
              onRemove={n => setConnectorNames(prev => prev.filter(x => x !== n))}
            />
            <SkillToolsField
              picked={tools}
              disabled={readOnly}
              optional={!readOnly}
              onAdd={n => setTools(prev => prev.includes(n) ? prev : [...prev, n])}
              onRemove={n => setTools(prev => prev.filter(x => x !== n))}
            />

            {/* Read-only only: whether somebody else's skill is shared, shown and not changed. */}
            {skill && !skill.official && (
              <SwitchRow
                className="py-0"
                title={t('Shared')}
                caption={t('Every user can see and use this skill.')}
                checked={skill.shared}
                onChange={() => undefined}
                disabled
              />
            )}
          </FormStack>

          {/* The right column. Stretches to the row's height (grid items do by default), and the
              textarea fills it - so Detail is as tall as the dialog allows, never less than the ten
              rows it used to be, and scrolls inside itself past that. */}
          <Field
            label={t('Detail')}
            description={t('Loaded only when this skill is needed.')}
            className="md:min-h-0"
          >
            {id => (
              <MarkdownField
                id={id}
                fill
                value={detail}
                onChange={setDetail}
                placeholder={t('Steps the agent follows with this skill...')}
                rows={10}
                disabled={readOnly}
                className="md:min-h-64"
              />
            )}
          </Field>
          </FormColumns>
        </DialogBody>
        {/* NO CLOSE BUTTON, since 2026-09-24 (maintainer's request): Escape and a click outside
            the panel close it, both through ModalShell. The footer appears only once something
            has been typed, to carry Cancel and Save - a Save beside a form nobody has touched
            offers an action that would do nothing. Read-only never has one. */}
        {!readOnly && dirty && (
          <DialogFooter>
            <Button variant="secondary" onClick={requestClose} disabled={save.isPending}>{t('Cancel')}</Button>
            <Button onClick={handleSave} disabled={save.isPending}>
              {save.isPending ? t('Saving...') : t('Save')}
            </Button>
          </DialogFooter>
        )}
      </>)}
    </ModalShell>
  )
}

/** The words of a skill's two search-and-choose fields. */
function usePickWords(kind: 'connectors' | 'tools'): SearchPickWords {
  const { t } = useTranslation()
  const shared = {
    loading: t('Loading...'),
    clear: t('Clear search'),
    remove: (name: string) => t('Remove {name}', { name }),
  }
  return kind === 'connectors' ? {
    ...shared,
    placeholder: t('Search connectors by name...'),
    noMatches: t('No matching connectors.'),
    noOptions: t('No connectors yet.'),
    noneChosen: t('No connectors chosen.'),
  } : {
    ...shared,
    placeholder: t('Search tools...'),
    noMatches: t('No tools match your search.'),
    noOptions: t('No tools available.'),
    noneChosen: t('No tools chosen.'),
  }
}

/**
 * The connectors a skill prefers: a search for one to add - the server matches the name, eight at a time - and under it
 * only the chosen ones. Disabled while read-only (or loading): nothing can be added, and the field stays in place.
 */
function SkillConnectorsField({ names, disabled, optional, onAdd, onRemove }: {
  names: string[]
  disabled: boolean
  optional: boolean
  onAdd: (name: string) => void
  onRemove: (name: string) => void
}) {
  const { t, locale } = useTranslation()
  const words = usePickWords('connectors')
  const [search, setSearch] = useState('')
  const [listOpen, setListOpen] = useState(false)
  const debounced = useDebounce(search.trim(), 300)
  // Asked only while the list is open; an empty box lists the first connectors there are.
  const { data: suggestions = [], isPending } = useMentionSuggestions(listOpen ? debounced : null)
  const options = useMemo(
    // Beside each, its kind of source by name - never the type's code, so nothing while the catalog has not answered.
    () => suggestions.map(r => {
      const kind = catalogTypeName(r.type)
      return { value: r.name, label: r.name, caption: kind ? t(kind) : undefined }
    }),
    [suggestions, t])
  return (
    <SearchPickField
      label={optional ? <OptionalLabel word={t('optional')}>{t('Connectors')}</OptionalLabel> : t('Connectors')}
      description={t('Searched first when this skill is used.')}
      options={options}
      chosen={names}
      onAdd={onAdd}
      onRemove={onRemove}
      words={words}
      disabled={disabled}
      loading={listOpen && isPending}
      serverFiltered
      onOpenChange={setListOpen}
      onQueryChange={setSearch}
      locale={locale}
      className="shrink-0"
    />
  )
}

/**
 * The tools a skill makes available: a search over the catalog, and under it only the chosen tools - each by the title a
 * person reads (toolDisplayName), never the code name, and never the tool's description: that is written for the model
 * ("call useServer first") and names other tools.
 */
function SkillToolsField({ picked, disabled, optional, onAdd, onRemove }: {
  picked: string[]
  disabled: boolean
  optional: boolean
  onAdd: (name: string) => void
  onRemove: (name: string) => void
}) {
  const { t, locale } = useTranslation()
  const words = usePickWords('tools')
  const { data: catalog = [], isPending } = useQuery({ queryKey: keys.chatTools(), queryFn: skillsApi.listTools })
  const options = useMemo(
    () => catalog.map(tool => ({ value: tool.name, label: toolDisplayName(tool.name, t) }))
      .sort((a, b) => a.label.localeCompare(b.label, locale)),
    [catalog, t, locale])
  return (
    <SearchPickField
      label={optional ? <OptionalLabel word={t('optional')}>{t('Tools')}</OptionalLabel> : t('Tools')}
      description={t('Tools this skill makes available.')}
      options={options}
      chosen={picked}
      onAdd={onAdd}
      onRemove={onRemove}
      words={words}
      disabled={disabled}
      loading={isPending}
      labelOf={name => toolDisplayName(name, t)}
      locale={locale}
      className="lg:flex-1 lg:min-h-0"
    />
  )
}
