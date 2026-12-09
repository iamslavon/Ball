namespace Ball.Application.Auth;

/// <summary>Who Google says signed in: the account's stable id (<c>sub</c>), profile name and email.</summary>
public sealed record GoogleIdentity(string Subject, string Name, string? Email);
