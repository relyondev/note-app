import { useI18n } from '@affine/i18n';

import { SettingGroup } from '../group';
import { RowLayout } from '../row.layout';
import { DeleteAccount } from './delete-account';
import { hotTag } from './index.css';

export const OthersGroup = () => {
  const t = useI18n();

  return (
    <SettingGroup title={t['com.affine.mobile.setting.others.title']()}>
      <RowLayout
        label={
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {t['com.affine.mobile.setting.others.discord']()}
            <div className={hotTag}>Hot</div>
          </div>
        }
      />
      <RowLayout
        label={t['com.affine.mobile.setting.others.github']()}
      />

      <RowLayout
        label={t['com.affine.mobile.setting.others.website']()}
      />

      <RowLayout
        label={t['com.affine.mobile.setting.others.privacy']()}
      />

      <RowLayout
        label={t['com.affine.mobile.setting.others.terms']()}
      />
      <DeleteAccount />
    </SettingGroup>
  );
};
