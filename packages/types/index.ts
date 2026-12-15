export interface IUser {
  userId: string
  firstName: string
  lastName: string
  email: string
  displayName: string | null
  username?: string | null
  birthDate: Date | null
  isVerified: boolean
  emailVerificationRequired?: boolean
  invisibleMode?: boolean
  onboardingCompletedAt?: string | null
  radarInvitePending?: boolean
  isVisible?: boolean
  lastLatitude?: number | string | null
  lastLongitude?: number | string | null
  lastSeenAt?: Date | null
  createdAt?: string
  updatedAt?: string
  Profile?: IProfile
}

export interface IAuthResponse {
  success: boolean
  data: {
    token: string
    user: IUser
  }
}

export interface IResendVerificationEmailResponse {
  message: string
}

export interface IVerifyEmailResponse {
  message: string
  user: IUser
}

export interface IDeleteConnectionResponse {
  message: string
}

export interface IConversation {
  conversationId: string
  user: Partial<IRadarUser>
  lastMessage: ILastMessage
  unreadCount: number
}

export interface IMessageResponse {
  messageId: string
  senderId: string
  receiverId: string
  content: string
  isRead: boolean
  createdAt: Date
  updatedAt?: Date
  deletedFor: string[]
  readAt?: string
  Sender?: Partial<IUserProfilePreview> | null
  Receiver?: Partial<IUserProfilePreview> | null
  Signal?: IRadarSignal | null
}

export type MessageSocketEvent = IMessageResponse | { senderId: string; timestamp: string }

export interface IMarkAsReadResponse {
  message: string
}

export interface IUnreadMessagesResponse {
  count: number
}

export interface INotificationResponse {
  notificationId: string
  userId: string
  type:
    | "MESSAGE"
    | "CONNECTION_REQUEST"
    | "CONNECTION_ACCEPTED"
    | "new_message"
    | "connection_request"
    | "connection_accept"
    | "signal_reply"
    | "profile_viewed"
  message: string
  isRead: boolean
  createdAt: Date
  updatedAt: Date
}

export interface IMarkNotificationsAsReadResponse {
  message: string
}

export interface IUnreadNotificationCountResponse {
  count: number
}

export interface IDeleteNotificationResponse {
  message: string
}

export interface UpdateProfileApi {
  User: Partial<IUser>
  Profile?: Partial<IProfile>
}

export interface UpdateProfileResponse {
  success: boolean
  data?: UpdateProfileApi
}
export interface IProfile {
  language?: string
  profileId?: string
  userId?: string
  photoUrl: string | null
  bio: string | null
  location?: string | null
  website?: string | null
  birthDate?: Date | null
  gender?: string | null
  pronouns?: string | null
  height?: number | null
  zodiac?: string | null
  education?: string | null
  work?: string | null
  interests: string[] | null
  createdAt?: Date
  updatedAt?: Date
  User?: IUser
  age?: number | null
  province?: string
  country?: string
  showAge?: boolean
  showLocation?: boolean
}

export interface IProfileResponse extends IProfile {
  profileId: string
  userId: string
  createdAt: Date
  updatedAt: Date
  User: IUser
}

export interface IDeleteProfileResponse {
  message: string
}

export interface Proximity {
  expiresAt?: string
  rank?: number
  distanceBand?: { min: number; max: number }
  sector?: "N" | "NE" | "E" | "SE" | "S" | "SW" | "W" | "NW" | null
}
export interface IRadarSignal extends Proximity {
  expiresAt?: string
  signalId: string
  senderId: string
  note?: string
  viewCount?: number
  createdAt: Date
  updatedAt: Date
  distance?: number
  Sender?: IUserProfilePreview | null
}

export interface IRadarNearbyResponse {
  nextCursor?: string | null
  hasMore?: boolean
  total?: number
  users: IRadarUser[]
  events: IEventResponse[]
  signals: IRadarSignal[]
}

export interface IUserResponse extends IUser {
  Profile: IProfile
}

export interface IUpdateUserResponse {
  userId: string
  firstName: string
  lastName: string
  email: string
  displayName: string | null
  username?: string | null
  birthDate: Date | null
  invisibleMode: boolean
  isVisible: boolean
}

export interface IUpdateLocationResponse {
  renewAfterSeconds: number
  ttlSeconds: number
}

export interface IToggleVisibilityResponse {
  userId: string
  isVisible: boolean
}

export interface IConnectionResponse {
  connectionId: string
  senderId: string
  receiverId: string
  status: "pending" | "accepted" | "rejected"
  createdAt: Date
  updatedAt: Date
  Sender: Partial<IRadarUser>
  Receiver: Partial<IRadarUser>
}

export interface IDeleteConnectionResponse {
  message: string
}

export interface ILastMessage {
  content: string
  createdAt: Date
  isRead: boolean
  senderId: string
}

export interface IConversationsResponse {
  conversations: IConversation[]
  total: number
}

export interface IProfileViewResponse {
  profileViewId: string
  viewerId: string
  viewedId: string
  createdAt: Date
  updatedAt: Date
  Viewer: {
    userId: string
    firstName: string
    lastName: string
    displayName: string | null
    Profile?: Partial<IProfile> | null
  } | null
}

export interface IRadarUser extends Proximity {
  userId: string
  firstName: string
  lastName: string
  email: string
  displayName: string | null
  username?: string | null
  birthDate: Date | null
  isVerified: boolean
  lastSeenAt: Date | null
  distance?: number
  Profile: {
    photoUrl: string | null
    bio: string | null
    age: number | null
    interests: string[] | null
    province?: string
    country?: string
    showAge: boolean
    showLocation: boolean
  }
}

export type IUserProfilePreview = Proximity &
  Pick<IRadarUser, "userId"> &
  Partial<Pick<IRadarUser, "displayName" | "distance" | "username">> & {
    Profile?: Partial<IRadarUser["Profile"]> | null
  }

export interface IUserSearchResponse {
  users: IUserProfilePreview[]
  hasMore: boolean
}

export interface EventPlaceMetadata {
  venueName?: string | null
  city?: string | null
  province?: string | null
  countryCode?: string | null
  placeId?: string | null
  geocodingProvider?: string | null
  timezone?: string | null
}

export type EventSourceType = "user" | "community" | "official" | "external"

export type ActivityType = "plan" | "event"
export interface Participation {
  participantCount?: number
  spotsLeft?: number
  hasWhatsAppGroup?: boolean
  availability?: "open" | "full"
  myParticipation?: "none" | "joined" | "organizer"
}
export interface IEventResponse extends EventPlaceMetadata, Participation {
  eventType?: ActivityType
  zone?: string | null
  nextSession?: string
  interestCount?: number
  isInterested?: boolean
  scheduleType?: "continuous" | "daily" | "specific" | "unknown"
  schedule?: { sessions: { startsAt: string; endsAt: string }[]; startDay?: string; endDay?: string } | null
  rank?: number
  locationSource?: "geocoded" | "manual" | null
  eventId: string
  userId: string | null
  title: string
  description: string | null
  location: string | null
  latitude: number | null
  longitude: number | null
  startDate: string
  endDate: string | null
  isPublic: boolean
  maxAttendees: number | null
  price: number | null
  currency?: string | null
  sourceType?: EventSourceType | null
  sourceName?: string | null
  sourceUrl?: string | null
  ticketUrl?: string | null
  publicationStatus?: string | null
  publishedAt?: string | null
  organizerName?: string | null
  Organizer?: { userId: string; displayName: string | null } | null
  imageUrl?: string | null
  imageAuthorized?: boolean | null
  lastVerifiedAt?: string | null
  canEdit?: boolean | null
  canDelete?: boolean | null
  createdAt: string
  updatedAt: string
  distance?: number
  /** Legacy count of users who marked interest. */
  attendeesCount?: number | null
  interestedCount?: number | null
  confirmedAttendeesCount?: number | null
  category?: string | null
  InterestedUsers?: Pick<IUser, "userId">[]
}

export type IEventApiResponse = Omit<IEventResponse, "latitude" | "longitude" | "price" | "distance"> & {
  latitude: string | number | null
  longitude: string | number | null
  price: string | number | null
  distance?: string | number | null
}

export interface EventWriteFields {
  imageUrl?: string | null
  eventType?: ActivityType
  zone?: string | null
  whatsappGroupUrl?: string | null
  title: string
  description?: string
  venueName?: string | null
  startDate: string
  endDate: string
  isPublic?: boolean
  maxAttendees?: number
  price?: number
  category?: string
}

export interface PlaceCoordinates {
  latitude: number
  longitude: number
}

export type EventLocationWrite =
  | {
      locationSource: "geocoded"
      locationConfirmed: true
      placeId: string
      confirmedCoordinates: PlaceCoordinates
    }
  | (PlaceCoordinates & {
      locationSource: "manual"
      locationConfirmed: true
      location: string
      city: string
      province: string
      countryCode: string
      timezone: string
    })

export type IEventCreatePayload = EventWriteFields & EventLocationWrite
export type IEventUpdatePayload = Partial<EventWriteFields> &
  (EventLocationWrite | { locationSource?: never })

export interface EventPlaceSearch {
  address: string
  city: string
  province: string
  countryCode?: string
  kind?: "address" | "venue"
}

export interface EventPlace extends EventPlaceMetadata, PlaceCoordinates {
  location: string
  locationSource?: "geocoded" | "manual" | null
  precision?: "approximate" | "exact"
}

export interface GeocodedPlace extends EventPlace {
  placeId: string
  geocodingProvider: string
  city: string
  province: string
  countryCode: string
  timezone: string
  precision: "approximate" | "exact"
}

export type EventsListQuery = {
  scope?: "organized" | "joined"
  eventType?: ActivityType
  city?: string
  zone?: string
  day?: string
  from?: string
  to?: string
  availability?: "open" | "full"
  category?: string
  page?: number
  limit?: number
} & ((PlaceCoordinates & { radius: number }) | { latitude?: never; longitude?: never; radius?: never })

export interface IEventsListResponse {
  rows: IEventResponse[]
  count: number
}

export type SocketEvents = {
  "update-location": { latitude: number; longitude: number }
  "send-message": { receiverId: string; content: string; signalId?: string }
  "connection-request": { receiverId: string }
  "connection-accepted": { connectionId: string }
  typing: { receiverId: string }
  "stop-typing": { receiverId: string }
  "radar:changed": void
  "events:changed": void
  "new-message": MessageSocketEvent
  "new-connection-request": IConnectionResponse
  "connection-request-accepted": IConnectionResponse
  "user-typing": { userId: string }
  "user-stopped-typing": { userId: string }
}
