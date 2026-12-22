/**
 * Content types hidden from the Content Manager (`content-manager.visible:
 * false`) that an admin panel still reads through its API.
 *
 * Strapi only registers explorer permissions for visible types, so hiding one
 * makes every role, Super Admin included, get a 403 on it. Registering `read`
 * here keeps them out of the menu while roles can be granted access from
 * Settings → Roles.
 */
const PANEL_READ_TYPES = [
  // src/admin/extensions/FormSubmissionsPanel
  'api::form-submission.form-submission',
  // src/admin/extensions/MagazineStatsPanel
  'api::magazine-stat.magazine-stat',
];

const READ_ACTION = 'plugin::content-manager.explorer.read';

export default (plugin: any) => {
  const createPermissionService = plugin.services.permission;

  plugin.services.permission = (context: { strapi: any }) => {
    const service = createPermissionService(context);
    return {
      ...service,
      // Must happen here and not in the app bootstrap: the admin syncs Super
      // Admin permissions and deletes unknown ones right after this runs.
      async registerPermissions() {
        await service.registerPermissions();
        const { actionProvider } = context.strapi.service('admin::permission');
        const action = actionProvider.get(READ_ACTION);
        // New array on purpose: all explorer actions share the same one.
        action.subjects = [...action.subjects, ...PANEL_READ_TYPES];
      },
    };
  };

  return plugin;
};
