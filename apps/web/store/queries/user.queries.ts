export const GET_CURRENT_USER = `
  query GetCurrentUser {
    getCurrentUser {
      id
      email
      displayName
      photoUrl
      phoneNumber
      isActive
      onboardingCompletedAt
      createdAt
      updatedAt
      preference {
        id
        baseCurrency
        timezone
        locale
        theme
        weekStartDay
      }
    }
  }
`;
