namespace Ball.Application.Tracks.Admin;

/// <summary>A track in the editor's list.</summary>
public sealed record AdminTrackSummary(int Id, string Name, DateTimeOffset UpdatedAt, bool IsPublished);
