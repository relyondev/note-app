// note: menu shell Note (M2). Utilitas yang jarang dipakai dikumpulkan di sini
// supaya daftar utama sidebar tetap pendek.
import { IconButton, Menu, MenuItem, MenuSeparator } from '@affine/component';
import { MenuItem as SidebarMenuItem } from '@affine/core/modules/app-sidebar/views';
import { WorkspaceDialogService } from '@affine/core/modules/dialogs';
import { DocsService } from '@affine/core/modules/doc';
import { EditorSettingService } from '@affine/core/modules/editor-setting';
import {
  TemplateListMenuAdd,
  TemplateListMenuContentScrollable,
} from '@affine/core/modules/template-doc/view/template-list-menu';
import { WorkbenchService } from '@affine/core/modules/workbench';
import { WorkspaceService } from '@affine/core/modules/workspace';
import { useI18n } from '@affine/i18n';
import track from '@affine/track';
import {
  ArrowDownSmallIcon,
  CollaborationIcon,
  ImportIcon,
  JournalIcon,
  MoreHorizontalIcon,
} from '@blocksuite/icons/rc';
import { useLiveData, useService } from '@toeverything/infra';
import { useCallback } from 'react';

import { useAsyncCallback } from '../hooks/affine-async-hooks';

/** Dokumen baru dari template, di sebelah tombol dokumen baru. */
export const NoteTemplateButton = () => {
  const t = useI18n();
  const docsService = useService(DocsService);
  const workbench = useService(WorkbenchService).workbench;
  const editorSetting = useService(EditorSettingService);
  const mode = useLiveData(
    editorSetting.editorSetting.settings$.selector(s => s.newDocDefaultMode)
  );

  const createFromTemplate = useAsyncCallback(
    async (templateId: string) => {
      const docId = await docsService.duplicateFromTemplate(templateId);
      workbench.openDoc(docId);
      track.$.sidebar.newDoc.quickStart({ with: 'template' });
    },
    [docsService, workbench]
  );

  // Mode "tanya" sudah punya pilihan template di tombol utamanya.
  if (mode === 'ask') {
    return null;
  }

  return (
    <Menu
      contentOptions={{ align: 'end', style: { width: 280 } }}
      items={
        <TemplateListMenuContentScrollable
          onSelect={createFromTemplate}
          suffixItems={
            <>
              <MenuSeparator />
              <TemplateListMenuAdd />
            </>
          }
        />
      }
    >
      <IconButton
        data-testid="sidebar-template-doc-entrance"
        aria-label={t['Template']()}
        tooltip={t['Template']()}
        size={16}
      >
        <ArrowDownSmallIcon />
      </IconButton>
    </Menu>
  );
};

/** Impor, undang anggota, dan bantuan. */
export const NoteMoreMenu = () => {
  const t = useI18n();
  const workspace = useService(WorkspaceService).workspace;
  const dialogs = useService(WorkspaceDialogService);
  const workbench = useService(WorkbenchService).workbench;

  const openImport = useCallback(() => {
    track.$.navigationPanel.importModal.open();
    dialogs.open('import', undefined, payload => {
      if (!payload) {
        return;
      }
      const { docIds, entryId, isWorkspaceFile } = payload;
      if (isWorkspaceFile && entryId) {
        workbench.openDoc(entryId);
      } else if (docIds.length > 1) {
        workbench.openAll();
      } else if (docIds.length === 1) {
        workbench.openDoc(docIds[0]);
      }
    });
  }, [dialogs, workbench]);

  const openMembers = useCallback(() => {
    dialogs.open('setting', { activeTab: 'workspace:members' });
  }, [dialogs]);

  return (
    <Menu
      contentOptions={{ side: 'right', align: 'end' }}
      items={
        <>
          <MenuItem
            data-testid="slider-bar-import-button"
            prefixIcon={<ImportIcon />}
            onClick={openImport}
          >
            <span data-testid="import-modal-trigger">{t['Import']()}</span>
          </MenuItem>
          {workspace.flavour === 'local' ? null : (
            <MenuItem
              data-testid="slider-bar-invite-members-button"
              prefixIcon={<CollaborationIcon />}
              onClick={openMembers}
            >
              {t['Invite Members']()}
            </MenuItem>
          )}
          {/* note: sengaja tanpa aksi. */}
          <MenuItem prefixIcon={<JournalIcon />}>
            {t['com.affine.app-sidebar.learn-more']()}
          </MenuItem>
        </>
      }
    >
      <SidebarMenuItem
        data-testid="sidebar-more-menu"
        icon={<MoreHorizontalIcon />}
      >
        {t['com.affine.rootAppSidebar.others']()}
      </SidebarMenuItem>
    </Menu>
  );
};
