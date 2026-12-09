using Ball.Domain.Users;

namespace Ball.Application.Users;

/// <summary>What a signed-in player sees about themselves: Google name and the nickname others see.</summary>
public sealed record UserProfile(int Id, string Name, string Nickname)
{
    public static UserProfile From(User user) => new(user.Id, user.Name, user.Nickname);
}
