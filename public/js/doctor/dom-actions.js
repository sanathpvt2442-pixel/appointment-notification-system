/**
 * Delegated event action handlers for dom-primitive-bindings (3-file standard).
 */
export function createDoctorDomActions(controller) {
  return {
    handleSubmit: async (event) => {
      if (event.target?.id !== "register-form") return;
      event.preventDefault();
      await controller.submitRegistration(event.target);
    },

    handleInput: (event) => {
      if (event.target?.id === "queue-search") {
        controller.setSearchQuery(event.target.value);
      }
    },

    handleClick: async (event) => {
      const actionEl = event.target?.closest("[data-action]");
      if (!actionEl) return;

      const action = actionEl.dataset.action;
      const pk = actionEl.dataset.pk ? Number(actionEl.dataset.pk) : null;

      if (action === "filter-status") {
        controller.setStatusFilter(actionEl.dataset.status || "All");
        return;
      }

      if (action === "call-next") {
        await controller.callNextWaiting();
        return;
      }

      if (action === "toggle-directory") {
        controller.toggleDirectoryView();
        return;
      }

      if (!pk) return;

      if (action === "call") {
        await controller.callAppointment(pk);
      } else if (action === "complete") {
        await controller.updateStatus(pk, "Completed");
      } else if (action === "waiting") {
        await controller.updateStatus(pk, "Waiting");
      } else if (action === "delete") {
        await controller.deleteAppointment(pk);
      }
    },
  };
}
