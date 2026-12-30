export type SubmissionStatus = 'not-started' | 'in-progress' | 'submitted'

export function useSharedLibraries() {
  const { list } = useLibraries()

  async function librariesSharedWithMe() {
    return list()
  }

  function statusFor(): SubmissionStatus {
    return 'not-started'
  }

  return { librariesSharedWithMe, statusFor }
}
