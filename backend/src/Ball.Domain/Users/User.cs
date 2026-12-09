namespace Ball.Domain.Users;

/// <summary>
/// A player who signed in with Google. <see cref="Name"/> and <see cref="Email"/> mirror the Google profile and are refreshed on every sign-in;
/// <see cref="Nickname"/> is what other players see (e.g. on a leaderboard) and belongs to the player: it starts as the Google name and only they change it.
/// </summary>
public class User
{
    public const int MinNicknameLength = 2;
    public const int MaxNicknameLength = 24;
    public const string DefaultNickname = "Player";

    public int Id { get; private set; }
    /// <summary>Google's stable id for the account (the ID token's <c>sub</c>), unlike the email, which can change.</summary>
    public string GoogleSubject { get; private set; }
    public string Name { get; private set; }
    public string? Email { get; private set; }
    public string Nickname { get; private set; }
    public DateTimeOffset CreatedAt { get; private set; }
    public DateTimeOffset LastSignInAt { get; private set; }

    private User(string googleSubject, string name, string? email, string nickname, DateTimeOffset createdAt, DateTimeOffset lastSignInAt)
    {
        GoogleSubject = googleSubject;
        Name = name;
        Email = email;
        Nickname = nickname;
        CreatedAt = createdAt;
        LastSignInAt = lastSignInAt;
    }

    public static User CreateFromGoogle(string googleSubject, string name, string? email, DateTimeOffset now)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(googleSubject);
        return new User(googleSubject, name.Trim(), email, NicknameFrom(name), now, now);
    }

    /// <summary>Refreshes the Google profile on sign-in. The nickname stays as the player chose it.</summary>
    public void RecordSignIn(string name, string? email, DateTimeOffset now)
    {
        Name = name.Trim();
        Email = email;
        LastSignInAt = now;
    }

    public void ChangeNickname(string nickname)
    {
        Nickname = ValidNickname(nickname);
    }

    private static string ValidNickname(string nickname)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(nickname);
        var trimmed = nickname.Trim();
        if (trimmed.Length < MinNicknameLength || trimmed.Length > MaxNicknameLength)
            throw new ArgumentException($"A nickname must be {MinNicknameLength} to {MaxNicknameLength} characters long.", nameof(nickname));
        if (trimmed.Any(char.IsControl))
            throw new ArgumentException("A nickname cannot contain tabs or line breaks.", nameof(nickname));
        return trimmed;
    }

    private static string NicknameFrom(string name)
    {
        var candidate = new string(name.Where(c => !char.IsControl(c)).ToArray()).Trim();
        if (candidate.Length > MaxNicknameLength) candidate = candidate[..MaxNicknameLength].TrimEnd();
        return candidate.Length >= MinNicknameLength ? candidate : DefaultNickname;
    }
}
