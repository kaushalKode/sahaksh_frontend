import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { eventsApi } from "../../services/api/events";
import { authApi } from "../auth/auth";
import type {
  CategoryInput,
  CompetitionInput,
  EventInput,
  EventPricingInput,
  ParticipantInput,
  RecordPaymentInput,
  RefundInput,
  ResultInput,
  VerifiedResultEditInput,
} from "../../types/api";

export const eventKeys = {
  all: ["events"] as const,
  detail: (id: string) => ["events", id] as const,
};

export const useEvents = () =>
  useQuery({
    queryKey: eventKeys.all,
    queryFn: ({ signal }) => eventsApi.list(signal),
  });

export const useEvent = (id?: string) =>
  useQuery({
    queryKey: eventKeys.detail(id ?? ""),
    queryFn: ({ signal }) => eventsApi.get(id!, signal),
    enabled: Boolean(id),
  });

export const useAssignEventAdmin = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ eventId, userId }: { eventId: string; userId: string }) =>
      eventsApi.assignAdmin(eventId, userId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: eventKeys.all }),
  });
};

export const useCreateEvent = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: EventInput) => eventsApi.create(payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: eventKeys.all }),
  });
};

export const useUpdateEvent = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ eventId, payload }: { eventId: string; payload: Partial<EventInput> }) =>
      eventsApi.update(eventId, payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: eventKeys.all }),
  });
};

export const useCreateEventAdmin = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      eventId,
      name,
      username,
      email,
      phone,
      password,
    }: {
      eventId: string;
      name: string;
      username?: string;
      email?: string;
      phone?: string;
      password: string;
    }) => {
      const account = await authApi.register({ name, username, email, phone, password, role: "VISITOR" });
      await eventsApi.assignAdmin(eventId, account.user.id);
      return account.user;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: eventKeys.all }),
  });
};

export const useAnalytics = (id?: string) =>
  useQuery({
    queryKey: ["events", id, "analytics"],
    queryFn: ({ signal }) => eventsApi.analytics(id!, signal),
    enabled: Boolean(id),
  });

export const useCompetitions = (id?: string) =>
  useQuery({
    queryKey: ["events", id, "competitions"],
    queryFn: ({ signal }) => eventsApi.competitions(id!, signal),
    enabled: Boolean(id),
  });

export const useCreateCompetition = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ eventId, payload }: { eventId: string; payload: CompetitionInput }) =>
      eventsApi.createCompetition(eventId, payload),
    onSuccess: (_data, variables) =>
      queryClient.invalidateQueries({ queryKey: ["events", variables.eventId, "competitions"] }),
  });
};

export const useUpdateCompetition = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      eventId: _eventId,
      competitionId,
      payload,
    }: {
      eventId: string;
      competitionId: string;
      payload: Partial<CompetitionInput>;
    }) => eventsApi.updateCompetition(competitionId, payload),
    onSuccess: (_data, variables) =>
      queryClient.invalidateQueries({ queryKey: ["events", variables.eventId, "competitions"] }),
  });
};

export const useDeleteCompetition = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ competitionId }: { eventId: string; competitionId: string }) =>
      eventsApi.deleteCompetition(competitionId),
    onSuccess: (_data, variables) =>
      queryClient.invalidateQueries({ queryKey: ["events", variables.eventId, "competitions"] }),
  });
};

export const useCategories = (eventId?: string) =>
  useQuery({
    queryKey: ["events", eventId, "categories"],
    queryFn: ({ signal }) => eventsApi.categories(eventId!, signal),
    enabled: Boolean(eventId),
  });

export const useCreateCategory = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ eventId, payload }: { eventId: string; payload: CategoryInput }) =>
      eventsApi.createCategory(eventId, payload),
    onSuccess: (_data, variables) =>
      queryClient.invalidateQueries({ queryKey: ["events", variables.eventId, "categories"] }),
  });
};

export const useUpdateCategory = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      categoryId,
      payload,
    }: {
      eventId: string;
      categoryId: string;
      payload: Partial<Omit<CategoryInput, "competitionId">>;
    }) => eventsApi.updateCategory(categoryId, payload),
    onSuccess: (_data, variables) =>
      queryClient.invalidateQueries({ queryKey: ["events", variables.eventId, "categories"] }),
  });
};

export const useDeleteCategory = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ categoryId }: { eventId: string; categoryId: string }) =>
      eventsApi.deleteCategory(categoryId),
    onSuccess: (_data, variables) =>
      queryClient.invalidateQueries({ queryKey: ["events", variables.eventId, "categories"] }),
  });
};

export const useEventPricing = (eventId?: string) =>
  useQuery({
    queryKey: ["events", eventId, "pricing"],
    queryFn: ({ signal }) => eventsApi.pricing(eventId!, signal),
    enabled: Boolean(eventId),
  });

export const useCreateEventPricing = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ eventId, payload }: { eventId: string; payload: EventPricingInput }) =>
      eventsApi.createPricing(eventId, payload),
    onSuccess: (_data, variables) =>
      queryClient.invalidateQueries({ queryKey: ["events", variables.eventId, "pricing"] }),
  });
};

export const useEventOrganizations = (eventId?: string) =>
  useQuery({
    queryKey: ["events", eventId, "organizations"],
    queryFn: ({ signal }) => eventsApi.organizations(eventId!, signal),
    enabled: Boolean(eventId),
  });

export const useLinkEventOrganization = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      eventId,
      payload,
    }: {
      eventId: string;
      payload: { organizationId: string; status?: "PENDING" | "APPROVED" | "SUSPENDED" };
    }) => eventsApi.linkOrganization(eventId, payload),
    onSuccess: (_data, variables) =>
      queryClient.invalidateQueries({ queryKey: ["events", variables.eventId, "organizations"] }),
  });
};

export const useConfigureOrganizationCommission = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      eventId,
      eventOrganizationId,
      payload,
    }: {
      eventId: string;
      eventOrganizationId: string;
      payload: {
        commissionParticipantAmount?: number;
        commissionVisitorAmount?: number;
        status?: "PENDING" | "APPROVED" | "SUSPENDED";
      };
    }) => eventsApi.configureOrganizationCommission(eventId, eventOrganizationId, payload),
    onSuccess: (_data, variables) =>
      queryClient.invalidateQueries({ queryKey: ["events", variables.eventId, "organizations"] }),
  });
};

export const useRegistrations = (id?: string) =>
  useQuery({
    queryKey: ["events", id, "registrations"],
    queryFn: ({ signal }) => eventsApi.registrations(id!, signal),
    enabled: Boolean(id),
  });

export const useUpdateRegistration = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      eventId,
      registrationId,
      payload,
    }: {
      eventId: string;
      registrationId: string;
      payload: { status?: string; eventOrganizationId?: string };
    }) => eventsApi.updateRegistration(eventId, registrationId, payload),
    onSuccess: (_data, variables) =>
      queryClient.invalidateQueries({ queryKey: ["events", variables.eventId, "registrations"] }),
  });
};

export const useAdminOverrideRegistration = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      eventId,
      payload,
    }: {
      eventId: string;
      payload: { participantId: string; eventOrganizationId: string; overrideReason: string };
    }) => eventsApi.adminOverrideRegistration(eventId, payload),
    onSuccess: (_data, variables) =>
      queryClient.invalidateQueries({ queryKey: ["events", variables.eventId, "registrations"] }),
  });
};

export const useRegistrationCompetitions = (eventId?: string, registrationId?: string) =>
  useQuery({
    queryKey: ["events", eventId, "registrations", registrationId, "competitions"],
    queryFn: ({ signal }) => eventsApi.registrationCompetitions(eventId!, registrationId!, signal),
    enabled: Boolean(eventId && registrationId),
  });

export const useAddRegistrationCompetition = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      eventId,
      registrationId,
      payload,
    }: {
      eventId: string;
      registrationId: string;
      payload: { competitionId: string; categoryId?: string; weight?: number };
    }) => eventsApi.addRegistrationCompetition(eventId, registrationId, payload),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["events", variables.eventId, "registrations", variables.registrationId, "competitions"],
      });
      queryClient.invalidateQueries({ queryKey: ["events", variables.eventId, "weigh-ins"] });
    },
  });
};

export const useEventWeighIns = (
  eventId?: string,
  filters?: { weighInStatus?: string; competitionId?: string; categoryId?: string },
) =>
  useQuery({
    queryKey: ["events", eventId, "weigh-ins", filters ?? {}],
    queryFn: ({ signal }) => eventsApi.weighIns(eventId!, filters, signal),
    enabled: Boolean(eventId),
  });

export const useFinalizeRegistrationWeighIn = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      eventId,
      registrationId,
      payload,
    }: {
      eventId: string;
      registrationId: string;
      payload: {
        weighInWeight: number;
        categoryOverrides?: Record<string, string>;
        overrideCategory?: boolean;
        notes?: string;
      };
    }) => eventsApi.finalizeRegistrationWeighIn(eventId, registrationId, payload),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["events", variables.eventId, "weigh-ins"] });
      queryClient.invalidateQueries({ queryKey: ["events", variables.eventId, "registrations"] });
      queryClient.invalidateQueries({ queryKey: ["public", "events"] });
    },
  });
};

export const useFinalizeEntryWeighIn = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      eventId,
      registrationId,
      registrationCompetitionId,
      payload,
    }: {
      eventId: string;
      registrationId: string;
      registrationCompetitionId: string;
      payload: {
        weighInWeight: number;
        categoryId?: string;
        overrideCategory?: boolean;
        notes?: string;
      };
    }) => eventsApi.finalizeEntryWeighIn(eventId, registrationId, registrationCompetitionId, payload),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["events", variables.eventId, "weigh-ins"] });
      queryClient.invalidateQueries({ queryKey: ["events", variables.eventId, "registrations"] });
      queryClient.invalidateQueries({
        queryKey: ["events", variables.eventId, "registrations", variables.registrationId, "competitions"],
      });
      queryClient.invalidateQueries({ queryKey: ["public", "events"] });
    },
  });
};

export const useRemoveRegistrationCompetition = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      eventId,
      registrationId,
      registrationCompetitionId,
    }: {
      eventId: string;
      registrationId: string;
      registrationCompetitionId: string;
    }) => eventsApi.removeRegistrationCompetition(eventId, registrationId, registrationCompetitionId),
    onSuccess: (_data, variables) =>
      queryClient.invalidateQueries({
        queryKey: ["events", variables.eventId, "registrations", variables.registrationId, "competitions"],
      }),
  });
};

export const useParticipantProfile = (participantId?: string) =>
  useQuery({
    queryKey: ["participants", participantId],
    queryFn: ({ signal }) => eventsApi.getParticipant(participantId!, signal),
    enabled: Boolean(participantId),
  });

export const useParticipantEvents = (participantId?: string) =>
  useQuery({
    queryKey: ["participants", participantId, "events"],
    queryFn: ({ signal }) => eventsApi.participantEvents(participantId!, signal),
    enabled: Boolean(participantId),
  });

export const useParticipantCompetitions = (participantId?: string) =>
  useQuery({
    queryKey: ["participants", participantId, "competitions"],
    queryFn: ({ signal }) => eventsApi.participantCompetitions(participantId!, signal),
    enabled: Boolean(participantId),
  });

export const useParticipantResults = (participantId?: string) =>
  useQuery({
    queryKey: ["participants", participantId, "results"],
    queryFn: ({ signal }) => eventsApi.participantResults(participantId!, signal),
    enabled: Boolean(participantId),
  });

export const useCreateParticipant = () =>
  useMutation({
    mutationFn: (payload: ParticipantInput) => eventsApi.createParticipant(payload),
  });

export const useUpdateParticipant = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ participantId, payload }: { participantId: string; payload: ParticipantInput }) =>
      eventsApi.updateParticipant(participantId, payload),
    onSuccess: (_data, variables) =>
      queryClient.invalidateQueries({ queryKey: ["participants", variables.participantId] }),
  });
};

// Competition scoring, results, leaderboard, votes
export const useCompetitionRegistrations = (competitionId?: string) =>
  useQuery({
    queryKey: ["competitions", competitionId, "registrations"],
    queryFn: ({ signal }) => eventsApi.competitionRegistrations(competitionId!, signal),
    enabled: Boolean(competitionId),
  });

export const useCompetitionResults = (competitionId?: string) =>
  useQuery({
    queryKey: ["competitions", competitionId, "results"],
    queryFn: ({ signal }) => eventsApi.competitionResults(competitionId!, signal),
    enabled: Boolean(competitionId),
  });

export const useCompetitionLeaderboard = (competitionId?: string) =>
  useQuery({
    queryKey: ["competitions", competitionId, "leaderboard"],
    queryFn: ({ signal }) => eventsApi.competitionLeaderboard(competitionId!, signal),
    enabled: Boolean(competitionId),
  });

export const useCompetitionVotes = (competitionId?: string) =>
  useQuery({
    queryKey: ["competitions", competitionId, "votes"],
    queryFn: ({ signal }) => eventsApi.competitionVotes(competitionId!, signal),
    enabled: Boolean(competitionId),
  });

export const usePublicLeaderboard = (slug?: string) =>
  useQuery({
    queryKey: ["public", "events", slug, "leaderboard"],
    queryFn: ({ signal }) => eventsApi.publicLeaderboard(slug!, signal),
    enabled: Boolean(slug),
  });

export const useCreateResult = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ payload }: { competitionId: string; payload: ResultInput }) =>
      eventsApi.createResult(payload),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["competitions", variables.competitionId, "results"] });
      queryClient.invalidateQueries({ queryKey: ["competitions", variables.competitionId, "leaderboard"] });
    },
  });
};

export const useVerifyResult = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ resultId }: { competitionId: string; resultId: string }) =>
      eventsApi.verifyResult(resultId),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["competitions", variables.competitionId, "results"] });
      queryClient.invalidateQueries({ queryKey: ["competitions", variables.competitionId, "leaderboard"] });
    },
  });
};

export const useVerifiedEditResult = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      resultId,
      payload,
    }: {
      competitionId: string;
      resultId: string;
      payload: VerifiedResultEditInput;
    }) => eventsApi.verifiedEditResult(resultId, payload),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["competitions", variables.competitionId, "results"] });
      queryClient.invalidateQueries({ queryKey: ["competitions", variables.competitionId, "leaderboard"] });
    },
  });
};

// Commerce
export const useOrders = (eventId?: string) =>
  useQuery({
    queryKey: ["events", eventId, "orders"],
    queryFn: ({ signal }) => eventsApi.orders(eventId!, signal),
    enabled: Boolean(eventId),
  });

export const useMyOrders = () =>
  useQuery({
    queryKey: ["orders", "me"],
    queryFn: ({ signal }) => eventsApi.myOrders(signal),
  });

export const useCreateOrder = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: { eventId: string; registrationCompetitionIds: string[]; currency?: string }) =>
      eventsApi.createOrder(payload),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["events", variables.eventId, "orders"] });
      queryClient.invalidateQueries({ queryKey: ["events", variables.eventId, "analytics"] });
      queryClient.invalidateQueries({ queryKey: ["orders", "me"] });
    },
  });
};

export const useCreateTicketOrder = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      eventId: string;
      quantity?: number;
      eventOrganizationId?: string;
      visitorUserId?: string;
    }) => eventsApi.createTicketOrder(payload),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["events", variables.eventId, "orders"] });
      queryClient.invalidateQueries({ queryKey: ["events", variables.eventId, "analytics"] });
      queryClient.invalidateQueries({ queryKey: ["orders", "me"] });
    },
  });
};

export const usePayments = (eventId?: string) =>
  useQuery({
    queryKey: ["events", eventId, "payments"],
    queryFn: ({ signal }) => eventsApi.payments(eventId!, signal),
    enabled: Boolean(eventId),
  });

export const useRecordPayment = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ payload }: { eventId: string; payload: RecordPaymentInput }) =>
      eventsApi.recordPayment(payload),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["events", variables.eventId, "orders"] });
      queryClient.invalidateQueries({ queryKey: ["events", variables.eventId, "payments"] });
      queryClient.invalidateQueries({ queryKey: ["events", variables.eventId, "commissions"] });
      queryClient.invalidateQueries({ queryKey: ["events", variables.eventId, "analytics"] });
    },
  });
};

export const useCreatePaymentCheckout = () =>
  useMutation({
    mutationFn: (orderId: string) => eventsApi.createPaymentCheckout(orderId),
  });

export const useCreateRazorpayOrder = () =>
  useMutation({
    mutationFn: (input: string | { orderId: string; authToken?: string }) => {
      const { orderId, authToken } = typeof input === "string" ? { orderId: input, authToken: undefined } : input;
      return eventsApi.createRazorpayOrder(orderId, authToken);
    },
  });

export const useVerifyRazorpayPayment = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: Parameters<typeof eventsApi.verifyRazorpayPayment>[0]) =>
      eventsApi.verifyRazorpayPayment(payload),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["orders", "me"] });
      queryClient.invalidateQueries({ queryKey: ["tickets", "me"] });
      queryClient.invalidateQueries({ queryKey: ["users", "me", "events"] });
      queryClient.invalidateQueries({ queryKey: ["orders", variables.orderId] });
    },
  });
};

export const useSimulateMockPayment = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      orderId,
      providerPaymentId,
      outcome,
      failureReason,
    }: {
      eventId?: string;
      organizationId?: string;
      orderId?: string;
      providerPaymentId?: string;
      outcome?: "CAPTURED" | "FAILED";
      failureReason?: string;
    }) => eventsApi.simulateMockPayment({ orderId, providerPaymentId, outcome, failureReason }),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["orders", "me"] });
      queryClient.invalidateQueries({ queryKey: ["tickets", "me"] });
      queryClient.invalidateQueries({ queryKey: ["users", "me", "events"] });
      if (variables.eventId) {
        queryClient.invalidateQueries({ queryKey: ["events", variables.eventId, "orders"] });
        queryClient.invalidateQueries({ queryKey: ["events", variables.eventId, "payments"] });
        queryClient.invalidateQueries({ queryKey: ["events", variables.eventId, "commissions"] });
        queryClient.invalidateQueries({ queryKey: ["events", variables.eventId, "registrations"] });
        queryClient.invalidateQueries({ queryKey: ["events", variables.eventId, "tickets"] });
        queryClient.invalidateQueries({ queryKey: ["events", variables.eventId, "analytics"] });
      }
      if (variables.organizationId) {
        queryClient.invalidateQueries({ queryKey: ["organizations", variables.organizationId, "participants"] });
        queryClient.invalidateQueries({ queryKey: ["organizations", variables.organizationId, "members"] });
        queryClient.invalidateQueries({ queryKey: ["organizations", variables.organizationId, "roster"] });
        queryClient.invalidateQueries({ queryKey: ["organizations", variables.organizationId, "commissions"] });
        queryClient.invalidateQueries({ queryKey: ["organizations", variables.organizationId, "analytics"] });
      }
    },
  });
};

export const useMockPayment = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      orderId,
      outcome,
      failureReason,
    }: {
      eventId: string;
      orderId: string;
      outcome?: "CAPTURED" | "FAILED";
      failureReason?: string;
    }) => eventsApi.mockPayment(orderId, { outcome, failureReason }),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["orders", "me"] });
      queryClient.invalidateQueries({ queryKey: ["events", variables.eventId, "orders"] });
      queryClient.invalidateQueries({ queryKey: ["events", variables.eventId, "payments"] });
      queryClient.invalidateQueries({ queryKey: ["events", variables.eventId, "commissions"] });
      queryClient.invalidateQueries({ queryKey: ["events", variables.eventId, "registrations"] });
      queryClient.invalidateQueries({ queryKey: ["events", variables.eventId, "tickets"] });
      queryClient.invalidateQueries({ queryKey: ["events", variables.eventId, "analytics"] });
    },
  });
};

export const useRefunds = (eventId?: string) =>
  useQuery({
    queryKey: ["events", eventId, "refunds"],
    queryFn: ({ signal }) => eventsApi.refunds(eventId!, signal),
    enabled: Boolean(eventId),
  });

export const useCreateRefund = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ payload }: { eventId: string; payload: RefundInput }) =>
      eventsApi.createRefund(payload),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["events", variables.eventId, "refunds"] });
      queryClient.invalidateQueries({ queryKey: ["events", variables.eventId, "analytics"] });
    },
  });
};

export const useProcessRefund = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ refundId, providerRef }: { eventId: string; refundId: string; providerRef?: string }) =>
      eventsApi.processRefund(refundId, providerRef),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["events", variables.eventId, "refunds"] });
      queryClient.invalidateQueries({ queryKey: ["events", variables.eventId, "orders"] });
      queryClient.invalidateQueries({ queryKey: ["events", variables.eventId, "commissions"] });
      queryClient.invalidateQueries({ queryKey: ["events", variables.eventId, "analytics"] });
    },
  });
};

export const useCommissions = (eventId?: string) =>
  useQuery({
    queryKey: ["events", eventId, "commissions"],
    queryFn: ({ signal }) => eventsApi.commissions(eventId!, signal),
    enabled: Boolean(eventId),
  });

// Tickets & Check-ins
export const useTickets = (id?: string) =>
  useQuery({
    queryKey: ["events", id, "tickets"],
    queryFn: ({ signal }) => eventsApi.tickets(id!, signal),
    enabled: Boolean(id),
  });

export const useMyTickets = (enabled = true) =>
  useQuery({
    queryKey: ["tickets", "me"],
    queryFn: ({ signal }) => eventsApi.myTickets(signal),
    enabled,
  });

export const useIssueTicket = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ orderItemId }: { eventId: string; orderItemId: string }) =>
      eventsApi.issueTicket(orderItemId),
    onSuccess: (_data, variables) =>
      queryClient.invalidateQueries({ queryKey: ["events", variables.eventId, "tickets"] }),
  });
};

export const useCheckins = (id?: string) =>
  useQuery({
    queryKey: ["events", id, "checkins"],
    queryFn: ({ signal }) => eventsApi.checkins(id!, signal),
    enabled: Boolean(id),
  });

export const useCheckinTicket = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      eventId,
      ticketId,
      mode = "event",
    }: {
      eventId: string;
      ticketId: string;
      mode?: "event" | "direct";
    }) =>
      mode === "direct"
        ? eventsApi.checkinTicket(ticketId)
        : eventsApi.createCheckin(eventId, ticketId),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["events", variables.eventId, "tickets"] });
      queryClient.invalidateQueries({ queryKey: ["events", variables.eventId, "checkins"] });
    },
  });
};

export const useScanCheckin = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ eventId, qrToken }: { eventId: string; qrToken: string }) =>
      eventsApi.scanCheckin(eventId, qrToken),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["events", variables.eventId, "tickets"] });
      queryClient.invalidateQueries({ queryKey: ["events", variables.eventId, "checkins"] });
    },
  });
};

// Media
export const useEventMedia = (eventId?: string) =>
  useQuery({
    queryKey: ["events", eventId, "media"],
    queryFn: ({ signal }) => eventsApi.media(eventId!, signal),
    enabled: Boolean(eventId),
  });

export const useManageEventMedia = (eventId?: string, enabled = true) =>
  useQuery({
    queryKey: ["events", eventId, "media", "manage"],
    queryFn: ({ signal }) => eventsApi.manageMedia(eventId!, signal),
    enabled: Boolean(eventId) && enabled,
  });

export const useUploadEventMedia = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ eventId, file, fields }: { eventId: string; file: File; fields?: { title?: string; caption?: string; tags?: string[]; visibility?: "PUBLIC" | "PRIVATE" } }) =>
      eventsApi.uploadEventMedia(eventId, file, fields),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["events", variables.eventId, "media"] });
      queryClient.invalidateQueries({ queryKey: ["events", variables.eventId, "media", "manage"] });
    },
  });
};

export const useModerateMedia = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ mediaId, status, note }: { mediaId: string; status: "PENDING" | "APPROVED" | "REJECTED"; note?: string }) =>
      eventsApi.moderateMedia(mediaId, status, note),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["events"] });
      queryClient.invalidateQueries({ queryKey: ["media", variables.mediaId] });
    },
  });
};

export const useUploadAvatar = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (file: File) => eventsApi.uploadAvatar(file),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["auth", "session"] }),
  });
};

export const useMyMedia = (enabled = true) =>
  useQuery({ queryKey: ["media", "me"], queryFn: ({ signal }) => eventsApi.myMedia(signal), enabled });

export const useToggleMediaLike = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ mediaId, liked }: { mediaId: string; liked: boolean }) => eventsApi.setMediaLike(mediaId, liked),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["media"] });
      queryClient.invalidateQueries({ queryKey: ["events"] });
    },
  });
};

export const useMediaComments = (mediaId?: string) =>
  useQuery({ queryKey: ["media", mediaId, "comments"], queryFn: ({ signal }) => eventsApi.mediaComments(mediaId!, signal), enabled: Boolean(mediaId) });

export const useCreateMediaComment = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ mediaId, body }: { mediaId: string; body: string }) => eventsApi.createMediaComment(mediaId, body),
    onSuccess: (_data, variables) => queryClient.invalidateQueries({ queryKey: ["media", variables.mediaId, "comments"] }),
  });
};

// Public Discovery, Visitor Voting, Comments & Participant Stats
export const usePublicEvents = () =>
  useQuery({
    queryKey: ["public", "events"],
    queryFn: ({ signal }) => eventsApi.publicEvents(signal),
  });

export const usePublicEvent = (slug?: string) =>
  useQuery({
    queryKey: ["public", "events", slug],
    queryFn: ({ signal }) => eventsApi.publicEvent(slug!, signal),
    enabled: Boolean(slug),
  });

export const usePublicCompetition = (slug?: string, competitionId?: string) =>
  useQuery({
    queryKey: ["public", "events", slug, "competitions", competitionId],
    queryFn: ({ signal }) => eventsApi.publicCompetition(slug!, competitionId!, signal),
    enabled: Boolean(slug && competitionId),
  });

export const usePublicParticipant = (participantId?: string) =>
  useQuery({
    queryKey: ["public", "participants", participantId],
    queryFn: ({ signal }) => eventsApi.publicParticipant(participantId!, signal),
    enabled: Boolean(participantId),
  });

export const usePublicOrganization = (codeOrSlug?: string) =>
  useQuery({
    queryKey: ["public", "organizations", codeOrSlug],
    queryFn: ({ signal }) => eventsApi.publicOrganization(codeOrSlug!, signal),
    enabled: Boolean(codeOrSlug?.trim()),
    retry: false,
  });

export const useSupportVote = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      eventId,
      competitionId,
      participantId,
    }: {
      eventId: string;
      competitionId: string;
      participantId: string;
      slug?: string;
    }) => eventsApi.supportVote(eventId, competitionId, participantId),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["votes", "me"] });
      if (variables.slug) {
        queryClient.invalidateQueries({
          queryKey: ["public", "events", variables.slug, "competitions", variables.competitionId],
        });
        queryClient.invalidateQueries({ queryKey: ["public", "events", variables.slug, "leaderboard"] });
      }
      queryClient.invalidateQueries({ queryKey: ["public", "participants", variables.participantId] });
    },
  });
};

export const useLiveVote = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      eventId,
      competitionId,
      participantId,
      voteValue,
    }: {
      eventId: string;
      competitionId: string;
      participantId: string;
      voteValue: number;
      slug?: string;
    }) => eventsApi.liveVote(eventId, competitionId, participantId, voteValue),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["votes", "me"] });
      if (variables.slug) {
        queryClient.invalidateQueries({
          queryKey: ["public", "events", variables.slug, "competitions", variables.competitionId],
        });
        queryClient.invalidateQueries({ queryKey: ["public", "events", variables.slug, "leaderboard"] });
      }
    },
  });
};

export const usePostComment = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      eventId,
      competitionId,
      participantId,
      body,
    }: {
      eventId: string;
      competitionId: string;
      participantId: string;
      body: string;
      slug?: string;
    }) => eventsApi.postComment(eventId, competitionId, { participantId, body }),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["comments", "me"] });
      if (variables.slug) {
        queryClient.invalidateQueries({
          queryKey: ["public", "events", variables.slug, "competitions", variables.competitionId],
        });
      }
      queryClient.invalidateQueries({ queryKey: ["public", "participants", variables.participantId] });
    },
  });
};

export const useMyVotes = (enabled = true) =>
  useQuery({
    queryKey: ["votes", "me"],
    queryFn: ({ signal }) => eventsApi.myVotes(signal),
    enabled,
  });

export const useMyComments = (enabled = true) =>
  useQuery({
    queryKey: ["comments", "me"],
    queryFn: ({ signal }) => eventsApi.myComments(signal),
    enabled,
  });

export const useMyEvents = (enabled = true) =>
  useQuery({
    queryKey: ["users", "me", "events"],
    queryFn: ({ signal }) => eventsApi.myEvents(signal),
    enabled,
  });

export const useParticipantStats = (participantId?: string) =>
  useQuery({
    queryKey: ["participants", participantId, "stats"],
    queryFn: ({ signal }) => eventsApi.participantStats(participantId!, signal),
    enabled: Boolean(participantId),
  });
