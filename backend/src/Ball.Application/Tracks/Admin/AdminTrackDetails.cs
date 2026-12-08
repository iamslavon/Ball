using Ball.Domain.Tracks;

namespace Ball.Application.Tracks.Admin;

/// <summary>A whole track as the editor sees it: the working definition plus whether (and when) it was published.</summary>
public sealed record AdminTrackDetails(
    int Id,
    string Name,
    string Definition,
    bool IsPublished,
    DateTimeOffset? PublishedAt,
    DateTimeOffset CreatedAt,
    DateTimeOffset UpdatedAt)
{
    public static AdminTrackDetails From(Track t) =>
        new(t.Id, t.Name, t.Definition, t.IsPublished, t.PublishedAt, t.CreatedAt, t.UpdatedAt);
}
