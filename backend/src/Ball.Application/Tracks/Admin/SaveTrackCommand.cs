namespace Ball.Application.Tracks.Admin;

/// <summary>Name and definition (JSON in the shared track format) to create a track with or update it to.</summary>
public sealed record SaveTrackCommand(string Name, string Definition);
