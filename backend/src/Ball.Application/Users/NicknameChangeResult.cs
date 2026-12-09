namespace Ball.Application.Users;

public sealed record NicknameChangeResult(NicknameChangeStatus Status, UserProfile? Profile = null, string? Error = null)
{
    public static NicknameChangeResult Ok(UserProfile profile) => new(NicknameChangeStatus.Ok, profile);
    public static readonly NicknameChangeResult NotFound = new(NicknameChangeStatus.NotFound);
    public static NicknameChangeResult Invalid(string error) => new(NicknameChangeStatus.Invalid, Error: error);
}
