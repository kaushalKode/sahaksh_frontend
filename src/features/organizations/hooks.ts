import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Organization, OrganizationInput } from "../../types/api";
import { organizationsApi } from "../../services/api/organizations";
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
      payload: Partial<Pick<Organization, "name" | "slug" | "type" | "contactEmail" | "contactPhone" | "status">>;
    }) => organizationsApi.update(organizationId, payload),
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
      admin: { name: string; email?: string; phone?: string; password: string };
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

export const useCreateAndRegisterParticipant = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      organizationId,
      user,
      eventId,
      competitionIds,
    }: {
      organizationId: string;
      user: { name: string; email?: string; phone?: string; password: string };
      eventId: string;
      competitionIds: string[];
    }) => {
      const created = await organizationsApi.createUser(organizationId, { ...user, role: "PARTICIPANT" });
      const participantId =
        (created as { participant?: { id?: string; _id?: string } }).participant?.id ??
        (created as { participant?: { _id?: string } }).participant?._id;
      if (!participantId) throw new Error("The participant profile was not returned by the server.");
      return organizationsApi.registerParticipant(organizationId, {
        eventId,
        participantId,
        competitionEntries: competitionIds.map((competitionId) => ({ competitionId })),
      });
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: organizationKeys.all }),
  });
};
