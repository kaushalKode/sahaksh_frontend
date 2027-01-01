import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  CheckoutSession,
  EventRegistration,
  Order,
  OrderItem,
  Organization,
  OrganizationInput,
  Participant,
  RegistrationCompetition,
  User,
} from "../../types/api";
import { eventsApi } from "../../services/api/events";
import { organizationsApi } from "../../services/api/organizations";
import { idOf } from "../../utils/format";
import { authApi } from "../auth/auth";

export const organizationKeys = { all: ["organizations"] as const };

export const useOrganizations = () =>
  useQuery({
    queryKey: organizationKeys.all,
    queryFn: ({ signal }) => organizationsApi.list(signal),
  });

export const useOrganization = (organizationId?: string) =>
  useQuery({
    queryKey: ["organizations", organizationId],
    queryFn: ({ signal }) => organizationsApi.get(organizationId!, signal),
    enabled: Boolean(organizationId),
  });

export const useUpdateOrganization = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      organizationId,
      payload,
    }: {
      organizationId: string;
      payload: Partial<Pick<Organization, "name" | "slug" | "type" | "contactEmail" | "contactPhone" | "facebookUrl" | "instagramUrl" | "whatsappNumber" | "googleMapsUrl" | "address" | "status">>;
    }) => organizationsApi.update(organizationId, payload),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: organizationKeys.all });
      queryClient.invalidateQueries({ queryKey: ["organizations", variables.organizationId] });
    },
  });
};

export const useUploadOrganizationLogo = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ organizationId, file }: { organizationId: string; file: File }) => eventsApi.uploadOrganizationLogo(organizationId, file),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: organizationKeys.all });
      queryClient.invalidateQueries({ queryKey: ["organizations", variables.organizationId] });
    },
  });
};

export const useCreateOrganization = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: OrganizationInput) => organizationsApi.create(payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: organizationKeys.all }),
  });
};

export const useCreateOrganizationWithAdmin = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      organization,
      admin,
    }: {
      organization: Omit<OrganizationInput, "orgAdminUserId">;
      admin: { name: string; username?: string; email?: string; phone?: string; password: string };
    }) => {
      const account = await authApi.register({ ...admin, role: "VISITOR" });
      return organizationsApi.create({ ...organization, orgAdminUserId: account.user.id });
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: organizationKeys.all }),
  });
};

export const useCreateOrganizationUser = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      organizationId,
      ...payload
    }: {
      organizationId: string;
      name: string;
      email?: string;
      phone?: string;
      password: string;
      role: "PARTICIPANT" | "VISITOR";
    }) => organizationsApi.createUser(organizationId, payload),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: organizationKeys.all });
      queryClient.invalidateQueries({ queryKey: ["organizations", variables.organizationId, "members"] });
    },
  });
};

export const useAddOrganizationMember = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ organizationId, userId }: { organizationId: string; userId: string }) =>
      organizationsApi.addMember(organizationId, userId),
    onSuccess: (_data, variables) =>
      queryClient.invalidateQueries({ queryKey: ["organizations", variables.organizationId, "members"] }),
  });
};

export const useUpdateOrganizationMember = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      organizationId,
      memberId,
      status,
    }: {
      organizationId: string;
      memberId: string;
      status: string;
    }) => organizationsApi.updateMember(organizationId, memberId, status),
    onSuccess: (_data, variables) =>
      queryClient.invalidateQueries({ queryKey: ["organizations", variables.organizationId, "members"] }),
  });
};

export const useOrganizationEvents = (organizationId?: string) =>
  useQuery({
    queryKey: ["organizations", organizationId, "events"],
    queryFn: ({ signal }) => organizationsApi.events(organizationId!, signal),
    enabled: Boolean(organizationId),
  });

export const useOrganizationMembers = (organizationId?: string) =>
  useQuery({
    queryKey: ["organizations", organizationId, "members"],
    queryFn: ({ signal }) => organizationsApi.members(organizationId!, signal),
    enabled: Boolean(organizationId),
  });

export const useOrganizationParticipants = (organizationId?: string) =>
  useQuery({
    queryKey: ["organizations", organizationId, "participants"],
    queryFn: ({ signal }) => organizationsApi.participants(organizationId!, signal),
    enabled: Boolean(organizationId),
  });

export const useOrganizationCommissions = (organizationId?: string) =>
  useQuery({
    queryKey: ["organizations", organizationId, "commissions"],
    queryFn: ({ signal }) => organizationsApi.commissions(organizationId!, signal),
    enabled: Boolean(organizationId),
  });

export const useOrganizationAnalytics = (organizationId?: string) =>
  useQuery({
    queryKey: ["organizations", organizationId, "analytics"],
    queryFn: ({ signal }) => organizationsApi.analytics(organizationId!, signal),
    enabled: Boolean(organizationId),
  });

export const useOrganizationCompetitions = (organizationId?: string, eventId?: string) =>
  useQuery({
    queryKey: ["organizations", organizationId, "events", eventId, "competitions"],
    queryFn: ({ signal }) => organizationsApi.competitions(organizationId!, eventId!, signal),
    enabled: Boolean(organizationId && eventId),
  });

export const useEventPricingForOrganization = (eventId?: string) =>
  useQuery({
    queryKey: ["events", eventId, "pricing"],
    queryFn: ({ signal }) => organizationsApi.pricing(eventId!, signal),
    enabled: Boolean(eventId),
  });

export type ParticipantCheckoutState = {
  role: "PARTICIPANT";
  organizationId: string;
  eventId: string;
  user: User;
  participant: Participant;
  registration: EventRegistration;
  competitionEntries: RegistrationCompetition[];
  order: Order;
  items: OrderItem[];
  checkout: CheckoutSession;
};

export type VisitorCheckoutState = {
  role: "VISITOR";
  organizationId: string;
  eventId: string;
  user: User;
  order: Order;
  items: OrderItem[];
  checkout: CheckoutSession;
};

export type OrgCheckoutState = ParticipantCheckoutState | VisitorCheckoutState;

export type OrgUserCreateInput = {
  name: string;
  username?: string;
  age?: number;
  weight?: number;
  avatarUrl?: string;
  bio?: string;
  facebookUrl?: string;
  instagramUrl?: string;
  whatsappNumber?: string;
  email?: string;
  phone?: string;
  password: string;
};

export const useCreateAndRegisterParticipant = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      organizationId,
      user,
      eventId,
      competitionIds,
      couponCode,
      resume,
      onStepProgress,
    }: {
      organizationId: string;
      user: OrgUserCreateInput;
      eventId: string;
      competitionIds: string[];
      couponCode?: string;
      resume?: {
        user?: User;
        participant?: Participant;
        registration?: EventRegistration;
        competitionEntries?: RegistrationCompetition[];
        order?: Order;
        items?: OrderItem[];
      };
      onStepProgress?: (partial: NonNullable<typeof resume>) => void;
    }): Promise<ParticipantCheckoutState> => {
      let createdUser = resume?.user;
      let participant = resume?.participant;
      if (!createdUser || !participant) {
        const created = await organizationsApi.createUser(organizationId, { ...user, role: "PARTICIPANT" });
        if (!created.participant || !idOf(created.participant)) {
          throw new Error("The participant profile was not returned by the server.");
        }
        createdUser = created.user;
        participant = created.participant;
        onStepProgress?.({ user: createdUser, participant });
      }

      let registration = resume?.registration;
      let competitionEntries = resume?.competitionEntries;
      if (!registration || !competitionEntries?.length) {
        const regResult = await organizationsApi.registerParticipant(organizationId, {
          eventId,
          participantId: idOf(participant),
          weight: user.weight,
          competitionEntries: competitionIds.map((competitionId) => ({ competitionId })),
        });
        registration = regResult.registration;
        competitionEntries = regResult.competitionEntries;
        onStepProgress?.({ user: createdUser, participant, registration, competitionEntries });
      }

      let order = resume?.order;
      let items = resume?.items;
      if (!order || !items?.length) {
        const entryIds = competitionEntries.map((entry) => idOf(entry)).filter(Boolean);
        const orderResult = await eventsApi.createOrder({
          eventId,
          registrationCompetitionIds: entryIds,
          couponCode: couponCode?.trim() || undefined,
        });
        order = orderResult.order;
        items = orderResult.items;
        onStepProgress?.({ user: createdUser, participant, registration, competitionEntries, order, items });
      }

      const checkoutResult = await eventsApi.createPaymentCheckout(idOf(order));
      return {
        role: "PARTICIPANT",
        organizationId,
        eventId,
        user: createdUser,
        participant,
        registration,
        competitionEntries,
        order,
        items,
        checkout: checkoutResult.checkout,
      };
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: organizationKeys.all });
      queryClient.invalidateQueries({ queryKey: ["organizations", variables.organizationId, "members"] });
      queryClient.invalidateQueries({ queryKey: ["organizations", variables.organizationId, "participants"] });
      queryClient.invalidateQueries({ queryKey: ["organizations", variables.organizationId, "roster"] });
      queryClient.invalidateQueries({ queryKey: ["orders", "me"] });
    },
  });
};

export const useCreateAndCheckoutVisitor = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      organizationId,
      user,
      eventId,
      eventOrganizationId,
      quantity,
      couponCode,
      resume,
      onStepProgress,
    }: {
      organizationId: string;
      user: OrgUserCreateInput;
      eventId: string;
      eventOrganizationId?: string;
      quantity: number;
      couponCode?: string;
      resume?: {
        user?: User;
        order?: Order;
        items?: OrderItem[];
      };
      onStepProgress?: (partial: NonNullable<typeof resume>) => void;
    }): Promise<VisitorCheckoutState> => {
      let createdUser = resume?.user;
      if (!createdUser) {
        const created = await organizationsApi.createUser(organizationId, { ...user, role: "VISITOR" });
        createdUser = created.user;
        onStepProgress?.({ user: createdUser });
      }

      let order = resume?.order;
      let items = resume?.items;
      if (!order || !items?.length) {
        const orderResult = await eventsApi.createTicketOrder({
          eventId,
          quantity,
          eventOrganizationId,
          visitorUserId: idOf(createdUser),
          couponCode: couponCode?.trim() || undefined,
        });
        order = orderResult.order;
        items = orderResult.items;
        onStepProgress?.({ user: createdUser, order, items });
      }

      const checkoutResult = await eventsApi.createPaymentCheckout(idOf(order));
      return {
        role: "VISITOR",
        organizationId,
        eventId,
        user: createdUser,
        order,
        items,
        checkout: checkoutResult.checkout,
      };
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: organizationKeys.all });
      queryClient.invalidateQueries({ queryKey: ["organizations", variables.organizationId, "members"] });
      queryClient.invalidateQueries({ queryKey: ["organizations", variables.organizationId, "roster"] });
      queryClient.invalidateQueries({ queryKey: ["orders", "me"] });
    },
  });
};

export const useOrganizationInvite = (organizationId?: string) =>
  useQuery({
    queryKey: ["organizations", organizationId, "invite"],
    queryFn: ({ signal }) => organizationsApi.invite(organizationId!, signal),
    enabled: Boolean(organizationId),
  });

export const useRegenerateOrganizationInvite = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (organizationId: string) => organizationsApi.regenerateInvite(organizationId),
    onSuccess: (data, organizationId) => {
      queryClient.setQueryData(["organizations", organizationId, "invite"], data);
    },
  });
};

export const useOrganizationRoster = (organizationId?: string) =>
  useQuery({
    queryKey: ["organizations", organizationId, "roster"],
    queryFn: ({ signal }) => organizationsApi.roster(organizationId!, signal),
    enabled: Boolean(organizationId),
  });
