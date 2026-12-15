import { randomBytes } from 'node:crypto';
import {
  AppError,
  ErrorCode,
  type ApplyInviteInput,
  type CreateHomeInput,
  type HouseholdDto,
  type InviteCodeResponseDto,
} from '@dwellio/shared';
import type {
  HouseholdRecord,
  HouseholdRepository,
} from '../repositories/household.repository.js';
import type { CryptoService } from './crypto.service.js';

const INVITE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const INVITE_CODE_LENGTH = 8;

export const generateInviteCode = (): string => {
  const bytes = randomBytes(INVITE_CODE_LENGTH);
  let code = '';
  for (let i = 0; i < INVITE_CODE_LENGTH; i += 1) {
    const byte = bytes[i] ?? 0;
    code += INVITE_ALPHABET[byte % INVITE_ALPHABET.length];
  }
  return code;
};

export class HouseholdService {
  constructor(
    private readonly householdRepository: HouseholdRepository,
    private readonly cryptoService: CryptoService,
  ) {}

  public async createHome(
    userId: string,
    input: CreateHomeInput,
  ): Promise<HouseholdDto> {
    const existing = await this.householdRepository.findByUserId(userId);
    if (existing !== null) {
      throw new AppError({
        code: ErrorCode.CONFLICT,
        statusCode: 409,
        message: 'User already belongs to a household',
      });
    }

    const inviteCode = generateInviteCode();
    const household = await this.householdRepository.createHouseholdWithMember(
      input.name,
      inviteCode,
      userId,
    );

    return this.toHouseholdDto(household);
  }

  public async getHome(userId: string): Promise<HouseholdDto> {
    const household = await this.householdRepository.findByUserId(userId);
    if (household === null) {
      throw new AppError({
        code: ErrorCode.NOT_FOUND,
        statusCode: 404,
        message: 'User does not belong to a household',
      });
    }

    return this.toHouseholdDto(household);
  }

  public async regenerateInvite(userId: string): Promise<InviteCodeResponseDto> {
    const household = await this.householdRepository.findByUserId(userId);
    if (household === null) {
      throw new AppError({
        code: ErrorCode.NOT_FOUND,
        statusCode: 404,
        message: 'User does not belong to a household',
      });
    }

    const inviteCode = generateInviteCode();
    await this.householdRepository.updateInviteCode(household.id, inviteCode);
    return { inviteCode };
  }

  public async applyInvite(
    userId: string,
    input: ApplyInviteInput,
  ): Promise<HouseholdDto> {
    const target = await this.householdRepository.findByInviteCode(input.inviteCode);
    if (target === null) {
      throw new AppError({
        code: ErrorCode.NOT_FOUND,
        statusCode: 404,
        message: 'Invalid invite code',
      });
    }

    const current = await this.householdRepository.findByUserId(userId);
    if (current !== null) {
      if (current.id === target.id) {
        return this.toHouseholdDto(target);
      }
      throw new AppError({
        code: ErrorCode.CONFLICT,
        statusCode: 409,
        message: 'User already belongs to another household',
      });
    }

    await this.householdRepository.addMember(target.id, userId);
    return this.toHouseholdDto(target);
  }

  private async toHouseholdDto(household: HouseholdRecord): Promise<HouseholdDto> {
    const members = await this.householdRepository.listMembers(household.id);
    return {
      id: household.id,
      name: household.name,
      inviteCode: household.inviteCode,
      members: members.map((member) => ({
        id: member.id,
        name: this.cryptoService.decrypt(member.nameEncrypted),
      })),
    };
  }
}
