const trigger = ref(0)

export function useSubmitTrigger() {
  function requestSubmit() {
    trigger.value++
  }
  return { trigger: readonly(trigger), requestSubmit }
}
