namespace Ball.Application.Users;

/// <summary>A player renames themselves: the nickname others see.</summary>
public sealed class ChangeNicknameHandler(IUserStore users)
{
    public async Task<NicknameChangeResult> HandleAsync(int userId, string nickname, CancellationToken cancellationToken)
    {
        if (await users.FindAsync(userId, cancellationToken) is not { } user) return NicknameChangeResult.NotFound;
        try
        {
            user.ChangeNickname(nickname);
        }
        catch (ArgumentException e)
        {
            return NicknameChangeResult.Invalid(e.Message);
        }
        await users.SaveChangesAsync(cancellationToken);
        return NicknameChangeResult.Ok(UserProfile.From(user));
    }
}
