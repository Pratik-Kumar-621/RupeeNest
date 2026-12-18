export const userTypeDefs = String.raw`
  type User {
    id: ID!, email: String!, displayName: String, photoUrl: String, phoneNumber: String, isActive: Boolean!
    onboardingCompletedAt: DateTime, createdAt: DateTime!, updatedAt: DateTime!, preference: UserPreference
  }
  type UserPreference {
    id: ID!, userId: ID!, baseCurrency: String!, timezone: String!, locale: String!, dateFormat: String!, theme: Theme!
    weekStartDay: Int!, notificationsEnabled: Boolean!, emailNotificationsEnabled: Boolean!, pushNotificationsEnabled: Boolean!
    budgetAlertsEnabled: Boolean!, recurringRemindersEnabled: Boolean!, biometricEnabled: Boolean!, createdAt: DateTime!, updatedAt: DateTime!
  }
  input PreferenceUpdateInput {
    baseCurrency: String, timezone: String, locale: String, dateFormat: String, theme: Theme, weekStartDay: Int
    notificationsEnabled: Boolean, emailNotificationsEnabled: Boolean, pushNotificationsEnabled: Boolean
    budgetAlertsEnabled: Boolean, recurringRemindersEnabled: Boolean, biometricEnabled: Boolean
  }
  input ProfileUpdateInput { displayName: String, photoUrl: String, phoneNumber: String }
  type Query {
    getCurrentUser: User!
    getUserProfile(userId: ID): User!
    getUserPreference: UserPreference!
  }
  type Mutation {
    updateProfile(input: ProfileUpdateInput!): User!
    deactivateAccount: User!
    updateUserPreference(input: PreferenceUpdateInput!): UserPreference!
  }
`;
