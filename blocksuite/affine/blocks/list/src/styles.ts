import { css } from 'lit';

export const listPrefix = css`
  .affine-list-block__prefix {
    display: flex;
    color: var(--affine-blue-700);
    font-size: var(--affine-font-sm);
    user-select: none;
    position: relative;
  }

  .affine-list-block__numbered {
    min-width: 22px;
    height: 24px;
    margin-left: 2px;
  }

  .affine-list-block__todo-prefix {
    display: flex;
    align-items: center;
    cursor: pointer;
    width: 24px;
    height: 24px;
    color: var(--affine-icon-color);
  }

  .affine-list-block__todo-prefix.readonly {
    cursor: default;
  }

  .affine-list-block__todo-prefix > svg {
    width: 20px;
    height: 20px;
  }
`;

export const listBlockStyles = css`
  affine-list {
    display: block;
    font-size: var(--affine-font-base);
  }

  affine-list code {
    font-size: calc(var(--affine-font-base) - 3px);
    padding: 0px 4px 2px;
  }

  .affine-list-block-container {
    box-sizing: border-box;
    border-radius: 4px;
    position: relative;
  }
  .affine-list-block-container .affine-list-block-container {
    margin-top: 0;
  }
  .affine-list-rich-text-wrapper {
    position: relative;
    display: flex;
  }
  .affine-list-rich-text-wrapper rich-text {
    flex: 1;
  }

  .note-todo-dates {
    position: relative;
    display: inline-flex;
    align-items: flex-start;
    gap: 6px;
    margin-left: 8px;
    padding-top: 2px;
    flex: none;
    user-select: none;
  }
  .note-todo-dates__chip {
    font-size: 12px;
    line-height: 20px;
    padding: 0 8px;
    border-radius: 10px;
    background: var(--affine-hover-color, rgba(0, 0, 0, 0.05));
    color: var(--affine-text-secondary-color);
    white-space: nowrap;
  }
  .note-todo-dates__chip--overdue {
    color: var(--affine-error-color, #b3261e);
    background: color-mix(in srgb, var(--affine-error-color, #b3261e) 12%, transparent);
  }
  .note-todo-dates__button {
    border: 0;
    background: transparent;
    cursor: pointer;
    font-size: 13px;
    line-height: 20px;
    padding: 0 4px;
    border-radius: 4px;
    opacity: 0;
    color: var(--affine-text-secondary-color);
  }
  .affine-list-rich-text-wrapper:hover .note-todo-dates__button,
  .note-todo-dates__button:focus-visible,
  .note-todo-dates__button[aria-expanded='true'] {
    opacity: 1;
  }
  @media (hover: none) {
    .note-todo-dates__button {
      opacity: 0.6;
    }
  }
  .note-todo-dates__popover {
    position: absolute;
    top: 26px;
    right: 0;
    z-index: 10;
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 10px;
    border-radius: 8px;
    background: var(--affine-background-overlay-panel-color, #fff);
    border: 1px solid var(--affine-border-color, rgba(0, 0, 0, 0.12));
    box-shadow: 0 4px 16px rgba(0, 0, 0, 0.16);
    font-size: 13px;
  }
  .note-todo-dates__field {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .note-todo-dates__field > span {
    width: 64px;
    color: var(--affine-text-secondary-color);
  }
  .note-todo-dates__field input {
    font: inherit;
    color: var(--affine-text-primary-color);
    background: transparent;
    border: 1px solid var(--affine-border-color, rgba(0, 0, 0, 0.12));
    border-radius: 4px;
    padding: 2px 4px;
  }
  .note-todo-dates__clear {
    border: 0;
    background: transparent;
    cursor: pointer;
    color: var(--affine-text-secondary-color);
  }

  .affine-list--checked {
    color: var(--affine-text-secondary-color);
  }

  ${listPrefix}
`;
