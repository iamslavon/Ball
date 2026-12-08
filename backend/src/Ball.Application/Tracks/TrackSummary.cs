namespace Ball.Application.Tracks;

/// <summary>A track as shown in a list: no definition, so the list stays light.</summary>
public sealed record TrackSummary(int Id, string Name, DateTimeOffset UpdatedAt);
