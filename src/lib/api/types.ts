/**
 * Shared TypeScript shapes for the Laravel API payloads.
 *
 * The API returns camelCase field names inherited from the legacy schema, so
 * existing components keep working unchanged. Only the fields actually used by
 * the interface are declared; unknown extra fields are tolerated.
 */

export type ISODate = string | null;

export interface Category {
  id: string;
  name: string;
  slug: string;
  type: "INSTITUTION" | "CLUB";
  color?: string | null;
}

export interface Institution {
  id: string;
  name: string;
  acronym?: string | null;
  slug: string;
  logo?: string | null;
  coverImage?: string | null;
  description?: string | null;
  longDescription?: string | null;
  type?: string | null;
  motto?: string | null;
  foundedYear?: number | null;
  accreditations?: string | null;
  campusList?: string | null;
  faculties?: string | null;
  address?: string | null;
  city?: string | null;
  country?: string;
  countryName?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  phone?: string | null;
  email?: string | null;
  website?: string | null;
  socialLinks?: string | null;
  programs?: string | null;
  domains?: string | null;
  verificationStatus: "UNVERIFIED" | "CLAIMED" | "VERIFIED" | "SUSPENDED" | "REJECTED";
  isActive: boolean;
  categoryId?: string | null;
  subscriberCount: number;
  category?: Category | null;
  clubsCount?: number;
  createdAt?: ISODate;
}

export interface Club {
  id: string;
  name: string;
  slug: string;
  logo?: string | null;
  coverImage?: string | null;
  description?: string | null;
  longDescription?: string | null;
  motto?: string | null;
  foundedYear?: string | null;
  meetingPlace?: string | null;
  meetingSchedule?: string | null;
  membershipFee?: string | null;
  targetAudience?: string | null;
  registrationNumber?: string | null;
  categoryId?: string | null;
  institutionId?: string | null;
  parentClubId?: string | null;
  isOfficial: boolean;
  verificationStatus: "UNVERIFIED" | "CLAIMED" | "VERIFIED" | "SUSPENDED" | "REJECTED";
  isActive: boolean;
  country?: string | null;
  city?: string | null;
  phone?: string | null;
  email?: string | null;
  website?: string | null;
  socialLinks?: string | null;
  subscriberCount: number;
  category?: Category | null;
  institution?: Pick<Institution, "id" | "name" | "slug" | "logo" | "country" | "city"> | null;
  parentClub?: Pick<Club, "id" | "name" | "slug" | "logo" | "coverImage"> | null;
  subClubs?: Pick<Club, "id" | "name" | "slug" | "logo" | "description">[];
  outgoingAffiliations?: Affiliation[];
  incomingAffiliations?: Affiliation[];
  createdAt?: ISODate;
}

export interface Affiliation {
  id: string;
  sourceClubId: string;
  targetType: "INSTITUTION" | "CLUB";
  targetClubId: string | null;
  targetInstitutionId: string | null;
  status: "PENDING" | "ACCEPTED" | "REJECTED" | "CANCELLED";
  message?: string | null;
  responseNote?: string | null;
  createdAt: ISODate;
  sourceClub?: Pick<Club, "id" | "name" | "slug" | "logo" | "description">;
  targetClub?: Pick<Club, "id" | "name" | "slug" | "logo"> | null;
  requestedBy?: { firstName: string; lastName: string } | null;
}

export interface MediaItem {
  url: string;
  type: "image" | "video" | "file";
  name?: string | null;
  size?: number | null;
}

export interface Post {
  id: string;
  title: string;
  content: string;
  image?: string | null;
  media?: MediaItem[];
  authorId: string;
  pageType: "INSTITUTION" | "CLUB";
  institutionId?: string | null;
  clubId?: string | null;
  type: "NEWS" | "ANNOUNCEMENT" | "EVENT" | "PRACTICAL" | "OFFICIAL";
  status: "DRAFT" | "PUBLISHED" | "WITHDRAWN";
  notifySubscribers: boolean;
  publishedAt?: ISODate;
  createdAt?: ISODate;
  isRead?: boolean;
  sourceName?: string;
  sourceLogo?: string | null;
  sourceSlug?: string;
  author?: {
    id: string;
    firstName: string;
    lastName: string;
    avatar?: string | null;
    username?: string;
  } | null;
  institution?: Pick<Institution, "id" | "name" | "slug" | "logo"> | null;
  club?: Pick<Club, "id" | "name" | "slug" | "logo"> | null;
}

export interface BlogArticle {
  id: string;
  slug: string;
  title: string;
  excerpt?: string | null;
  /** Présent uniquement sur la fiche et en administration. */
  content?: string;
  coverImage?: string | null;
  category?: string | null;
  tags?: string[];
  status: "DRAFT" | "PUBLISHED" | "WITHDRAWN";
  publishedAt?: ISODate | null;
  createdAt?: ISODate;
  updatedAt?: ISODate;
  viewCount: number;
  author?: {
    id: string;
    firstName: string;
    lastName: string;
    avatar?: string | null;
  } | null;
}

export interface Subscription {
  id: string;
  pageType: "INSTITUTION" | "CLUB";
  institutionId: string | null;
  clubId: string | null;
  createdAt: ISODate;
  institution?: Pick<Institution, "id" | "name" | "slug" | "logo" | "city" | "verificationStatus"> | null;
  club?:
    | (Pick<Club, "id" | "name" | "slug" | "logo"> & { institution?: { name: string } | null })
    | null;
}

export interface Notification {
  id: string;
  type: "NEW_POST" | "ANNOUNCEMENT" | "EVENT" | "SYSTEM";
  createdAt: ISODate;
  postId: string;
  isRead: boolean;
  post: Post | null;
}

export interface SessionUser {
  id: string;
  email: string;
  username: string;
  firstName: string;
  lastName: string;
  fullName?: string;
  avatar?: string | null;
  bio?: string | null;
  city?: string | null;
  country?: string;
  phone?: string | null;
  systemRole:
    | "USER"
    | "STUDENT"
    | "CLUB_LEADER"
    | "INSTITUTION_ADMIN"
    | "MODERATOR"
    | "SUPER_ADMIN";
  isActive: boolean;
  school?: string | null;
  studyDomain?: string | null;
  specialty?: string | null;
  degreeLevel?: string | null;
  academicYear?: string | null;
  educations?: string | null;
  skills?: string | null;
  experiences?: string | null;
  linkedinUrl?: string | null;
  githubUrl?: string | null;
  createdAt?: ISODate;
}

export interface TeamMember {
  id: string;
  userId: string;
  roleId: string;
  pageType: "INSTITUTION" | "CLUB";
  isActive: boolean;
  role: { id: string; key: string; name: string; scope: string; permissions: string[] };
  user?: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    avatar?: string | null;
    username?: string;
  };
  extraPermissions?: string[];
}

export interface ManagedPage {
  assignmentId: string;
  pageType: "INSTITUTION" | "CLUB";
  pageId: string;
  name: string;
  slug: string;
  logo?: string | null;
  description?: string | null;
  isOfficial?: boolean | null;
  verificationStatus: "UNVERIFIED" | "CLAIMED" | "VERIFIED" | "SUSPENDED" | "REJECTED";
  subscriberCount: number;
  postsCount: number;
  roleKey: string;
  roleName: string;
  permissions: string[];
}

export interface Paginated<T> {
  page: number;
  perPage: number;
  total: number;
  items: T;
}
