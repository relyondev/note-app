import '@blocksuite/affine-shared/commands';

import { CaptionedBlockComponent } from '@blocksuite/affine-components/caption';
import { playCheckAnimation } from '@blocksuite/affine-components/icons';
import { TOGGLE_BUTTON_PARENT_CLASS } from '@blocksuite/affine-components/toggle-button';
import { DefaultInlineManagerExtension } from '@blocksuite/affine-inline-preset';
import type { ListBlockModel } from '@blocksuite/affine-model';
import type { RichText } from '@blocksuite/affine-rich-text';
import {
  BLOCK_CHILDREN_CONTAINER_PADDING_LEFT,
  EDGELESS_TOP_CONTENTEDITABLE_SELECTOR,
} from '@blocksuite/affine-shared/consts';
import { DocModeProvider } from '@blocksuite/affine-shared/services';
import { getViewportElement } from '@blocksuite/affine-shared/utils';
import type { BlockComponent } from '@blocksuite/std';
import { BlockSelection, TextSelection } from '@blocksuite/std';
import {
  getInlineRangeProvider,
  type InlineRangeProvider,
} from '@blocksuite/std/inline';
import type { BaseSelection } from '@blocksuite/store';
import { effect } from '@preact/signals-core';
import { html, nothing, type TemplateResult } from 'lit';
import { query, state } from 'lit/decorators.js';
import { classMap } from 'lit/directives/class-map.js';
import { repeat } from 'lit/directives/repeat.js';
import { styleMap } from 'lit/directives/style-map.js';

import { correctNumberedListsOrderToPrev } from './commands/utils.js';
import { listBlockStyles } from './styles.js';
import { getListIcon } from './utils/get-list-icon.js';

type TodoDateKey = 'note:schedule' | 'note:deadline';

const pad = (n: number) => String(n).padStart(2, '0');
const todayIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
const formatIso = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
};

export class ListBlockComponent extends CaptionedBlockComponent<ListBlockModel> {
  static override styles = listBlockStyles;

  private _inlineRangeProvider: InlineRangeProvider | null = null;

  private readonly _onClickIcon = (e: MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();

    if (this.model.props.type === 'toggle') {
      if (this.store.readonly) {
        this._readonlyCollapsed = !this._readonlyCollapsed;
      } else {
        this.store.captureSync();
        this.store.updateBlock(this.model, {
          collapsed: !this.model.props.collapsed,
        });
      }

      return;
    } else if (this.model.props.type === 'todo') {
      if (this.store.readonly) return;

      this.store.captureSync();
      const checkedPropObj = { checked: !this.model.props.checked };
      this.store.updateBlock(this.model, checkedPropObj);
      if (this.model.props.checked) {
        const checkEl = this.querySelector('.affine-list-block__todo-prefix');
        if (checkEl) {
          playCheckAnimation(checkEl).catch(console.error);
        }
      }
      return;
    }
    this._select();
  };

  // note: jadwal dan deadline pada todo (M5)
  private readonly _onOutsidePointerDown = (e: Event) => {
    if (!e.composedPath().includes(this._datesRoot ?? this)) {
      this._closeDates();
    }
  };

  private _openDates() {
    this._datesOpen = true;
    document.addEventListener('pointerdown', this._onOutsidePointerDown, true);
  }

  private _closeDates() {
    this._datesOpen = false;
    document.removeEventListener(
      'pointerdown',
      this._onOutsidePointerDown,
      true
    );
  }

  private _setDate(key: TodoDateKey, value: string) {
    if (this.store.readonly) return;
    this.store.captureSync();
    this.store.updateBlock(this.model, { [key]: value || undefined });
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this._closeDates();
  }

  private _renderDates() {
    const { props } = this.model;
    if (props.type !== 'todo') return nothing;
    const schedule = props['note:schedule'];
    const deadline = props['note:deadline'];
    const readonly = this.store.readonly;
    if (readonly && !schedule && !deadline) return nothing;
    const overdue = !!deadline && !props.checked && deadline < todayIso();

    const field = (label: string, key: TodoDateKey, value?: string) => html`
      <label class="note-todo-dates__field">
        <span>${label}</span>
        <input
          type="date"
          data-testid=${key === 'note:schedule'
            ? 'todo-schedule-input'
            : 'todo-deadline-input'}
          .value=${value ?? ''}
          @change=${(e: Event) =>
            this._setDate(key, (e.target as HTMLInputElement).value)}
        />
        ${value
          ? html`<button
              type="button"
              class="note-todo-dates__clear"
              aria-label=${`Clear ${label.toLowerCase()}`}
              @click=${() => this._setDate(key, '')}
            >
              ×
            </button>`
          : nothing}
      </label>
    `;

    return html`<span
      class="note-todo-dates"
      contenteditable="false"
      @keydown=${(e: KeyboardEvent) => {
        e.stopPropagation();
        if (e.key === 'Escape') this._closeDates();
      }}
    >
      ${schedule
        ? html`<span
            class="note-todo-dates__chip"
            data-testid="todo-schedule-chip"
            title="Scheduled"
            >${formatIso(schedule)}</span
          >`
        : nothing}
      ${deadline
        ? html`<span
            class=${classMap({
              'note-todo-dates__chip': true,
              'note-todo-dates__chip--deadline': true,
              'note-todo-dates__chip--overdue': overdue,
            })}
            data-testid="todo-deadline-chip"
            title=${overdue ? 'Overdue' : 'Deadline'}
            >⚑ ${formatIso(deadline)}</span
          >`
        : nothing}
      ${readonly
        ? nothing
        : html`<button
            type="button"
            class="note-todo-dates__button"
            data-testid="todo-dates-button"
            aria-label="Set schedule and deadline"
            aria-expanded=${this._datesOpen}
            @click=${() =>
              this._datesOpen ? this._closeDates() : this._openDates()}
          >
            ${schedule || deadline ? '✎' : '📅'}
          </button>`}
      ${this._datesOpen && !readonly
        ? html`<div class="note-todo-dates__popover" role="dialog">
            ${field('Schedule', 'note:schedule', schedule)}
            ${field('Deadline', 'note:deadline', deadline)}
          </div>`
        : nothing}
    </span>`;
  }

  get attributeRenderer() {
    return this.inlineManager.getRenderer();
  }

  get attributesSchema() {
    return this.inlineManager.getSchema();
  }

  get embedChecker() {
    return this.inlineManager.embedChecker;
  }

  get inlineManager() {
    return this.std.get(DefaultInlineManagerExtension.identifier);
  }

  override get topContenteditableElement() {
    if (this.std.get(DocModeProvider).getEditorMode() === 'edgeless') {
      return this.closest<BlockComponent>(
        EDGELESS_TOP_CONTENTEDITABLE_SELECTOR
      );
    }
    return this.rootComponent;
  }

  private _select() {
    const selection = this.host.selection;
    selection.update(selList => {
      return selList
        .filter<BaseSelection>(
          sel => !sel.is(TextSelection) && !sel.is(BlockSelection)
        )
        .concat(selection.create(BlockSelection, { blockId: this.blockId }));
    });
  }

  override connectedCallback() {
    super.connectedCallback();

    this._inlineRangeProvider = getInlineRangeProvider(this);

    this.disposables.add(
      effect(() => {
        const collapsed = this.model.props.collapsed$.value;
        this._readonlyCollapsed = collapsed;
      })
    );

    this.disposables.add(
      effect(() => {
        const type = this.model.props.type$.value;
        const order = this.model.props.order$.value;
        // old numbered list has no order
        if (type === 'numbered' && !Number.isInteger(order)) {
          correctNumberedListsOrderToPrev(this.store, this.model, false);
        }
        // if list is not numbered, order should be null
        if (type !== 'numbered' && order !== null) {
          this.model.props.order = null;
        }
      })
    );
  }

  override async getUpdateComplete() {
    const result = await super.getUpdateComplete();
    await this._richTextElement?.updateComplete;
    return result;
  }

  override renderBlock(): TemplateResult<1> {
    const { model, _onClickIcon } = this;
    const widgets = html`${repeat(
      Object.entries(this.widgets),
      ([id]) => id,
      ([_, widget]) => widget
    )}`;
    const collapsed = this.store.readonly
      ? this._readonlyCollapsed
      : model.props.collapsed;

    const listIcon = getListIcon(model, !collapsed, _onClickIcon);

    const textAlignStyle = styleMap({
      textAlign: this.model.props.textAlign$?.value,
    });

    const children = html`<div
      class="affine-block-children-container"
      style=${styleMap({
        paddingLeft: `${BLOCK_CHILDREN_CONTAINER_PADDING_LEFT}px`,
        display: collapsed ? 'none' : undefined,
      })}
    >
      ${this.renderChildren(this.model)}
    </div>`;

    return html`
      <div class=${'affine-list-block-container'} style="${textAlignStyle}">
        <div
          class=${classMap({
            'affine-list-rich-text-wrapper': true,
            'affine-list--checked':
              this.model.props.type === 'todo' && this.model.props.checked,
            [TOGGLE_BUTTON_PARENT_CLASS]: true,
          })}
        >
          ${
            this.model.children.length > 0
              ? html`
                  <blocksuite-toggle-button
                    .collapsed=${collapsed}
                    .updateCollapsed=${(value: boolean) => {
                      if (this.store.readonly) {
                        this._readonlyCollapsed = value;
                      } else {
                        this.store.captureSync();
                        this.store.updateBlock(this.model, {
                          collapsed: value,
                        });
                      }
                    }}
                  ></blocksuite-toggle-button>
                `
              : nothing
          }
          ${listIcon}
          <rich-text
            .yText=${this.model.props.text.yText}
            .inlineEventSource=${this.topContenteditableElement ?? nothing}
            .undoManager=${this.store.history.undoManager}
            .attributeRenderer=${this.attributeRenderer}
            .attributesSchema=${this.attributesSchema}
            .markdownMatches=${this.inlineManager?.markdownMatches}
            .embedChecker=${this.embedChecker}
            .readonly=${this.store.readonly}
            .inlineRangeProvider=${this._inlineRangeProvider}
            .enableClipboard=${false}
            .enableUndoRedo=${false}
            .verticalScrollContainerGetter=${() =>
              getViewportElement(this.host)}
          ></rich-text>
          ${this._renderDates()}
        </div>

        ${children} ${widgets}
      </div>
    `;
  }

  @state()
  private accessor _readonlyCollapsed = false;

  @state()
  private accessor _datesOpen = false;

  @query('.note-todo-dates')
  private accessor _datesRoot: HTMLElement | null = null;

  @query('rich-text')
  private accessor _richTextElement: RichText | null = null;

  override accessor blockContainerStyles = {
    margin: 'var(--affine-list-margin, 10px 0)',
  };
}
