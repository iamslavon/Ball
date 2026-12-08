namespace Ball.Application.Tracks;

/// <summary>A whole track, including its definition (JSON in the shared track format).</summary>
public sealed record TrackDetails(int Id, string Name, string Definition, DateTimeOffset CreatedAt, DateTimeOffset UpdatedAt);
