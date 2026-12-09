namespace Ball.Application.Users;

public sealed class GetProfileHandler(IUserStore users)
{
    public async Task<UserProfile?> HandleAsync(int userId, CancellationToken cancellationToken) =>
        await users.FindAsync(userId, cancellationToken) is { } user ? UserProfile.From(user) : null;
}
