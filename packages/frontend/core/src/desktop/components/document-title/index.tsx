import { NotificationCountService } from '@affine/core/modules/notification';
import { WorkbenchService } from '@affine/core/modules/workbench';
import { NOTE_PRODUCT_NAME } from '@affine/env/constant';
import { useLiveData, useService } from '@toeverything/infra';
import { useEffect } from 'react';

export const DocumentTitle = () => {
  const notificationCountService = useService(NotificationCountService);
  const notificationCount = useLiveData(notificationCountService.count$);
  const workbenchService = useService(WorkbenchService);
  const workbenchView = useLiveData(workbenchService.workbench.activeView$);
  const viewTitle = useLiveData(workbenchView.title$);

  useEffect(() => {
    const prefix = notificationCount > 0 ? `(${notificationCount}) ` : '';
    document.title =
      prefix +
      (viewTitle ? `${viewTitle} · ${NOTE_PRODUCT_NAME}` : NOTE_PRODUCT_NAME);

    return () => {
      document.title = NOTE_PRODUCT_NAME;
    };
  }, [notificationCount, viewTitle]);

  return null;
};
